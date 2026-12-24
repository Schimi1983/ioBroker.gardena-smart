/* eslint-disable @typescript-eslint/require-await -- fakes implement async interfaces */
import assert from 'node:assert/strict';
import type { GatewayClient } from '../local/gateway-client';
import { DeviceManager, serialFromDeviceId } from './device-manager';

interface Call {
	op: 'write' | 'execute';
	device: string;
	path: string;
	payload?: unknown;
}

/** Minimal in-memory adapter for the DeviceManager */
function fakeAdapter(): { adapter: ioBroker.Adapter; states: Map<string, ioBroker.State>; logs: string[] } {
	const states = new Map<string, ioBroker.State>();
	const objects = new Map<string, any>();
	const logs: string[] = [];
	const ns = 'gardena-smart.0';
	const full = (id: string): string => (id.startsWith(ns) ? id : `${ns}.${id}`);
	const adapter = {
		namespace: ns,
		log: {
			debug: () => undefined,
			info: (m: string) => logs.push(m),
			warn: (m: string) => logs.push(m),
			error: (m: string) => logs.push(m),
		},
		extendObject: async (id: string, obj: any) => {
			objects.set(full(id), {
				...(objects.get(full(id)) ?? {}),
				...obj,
				common: { ...(objects.get(full(id))?.common ?? {}), ...obj.common },
			});
		},
		getObjectAsync: async (id: string) => objects.get(full(id)) ?? null,
		getObjectViewAsync: async (_d: string, _s: string, p: { startkey: string; endkey: string }) => ({
			rows: [...objects.entries()]
				.filter(([k, o]) => o.type === 'state' && k >= p.startkey && k <= p.endkey)
				.map(([id]) => ({ id })),
		}),
		delObjectAsync: async (id: string) => {
			objects.delete(full(id));
		},
		setObjectNotExistsAsync: async () => undefined,
		getStateAsync: async (id: string) => states.get(full(id)) ?? null,
		setState: async (id: string, val: any, ack?: boolean) => {
			const st = val && typeof val === 'object' && 'val' in val ? val : { val, ack };
			states.set(full(id), st);
		},
		setStateChangedAsync: async (id: string, val: any, ack?: boolean) => {
			const st = val && typeof val === 'object' && 'val' in val ? val : { val, ack };
			states.set(full(id), st);
		},
	} as unknown as ioBroker.Adapter;
	return { adapter, states, logs };
}

function fakeClient(calls: Call[]): GatewayClient {
	return {
		write: async (_s: string, device: string, path: string, payload: unknown) => {
			calls.push({ op: 'write', device, path, payload });
		},
		execute: async (_s: string, device: string, path: string, payload?: unknown) => {
			calls.push({ op: 'execute', device, path, payload });
		},
	} as unknown as GatewayClient;
}

const online = { connection_status: { 0: { online: { vb: true } } } };
const cmd = (val: ioBroker.StateValue): ioBroker.State => ({ val, ack: false }) as ioBroker.State;

describe('DeviceManager commands', () => {
	async function setup(
		devices: Record<string, { service: 'lemonbeatd' | 'lwm2mserver'; tree: Record<string, unknown> }>,
	): Promise<{
		dm: DeviceManager;
		calls: Call[];
		states: Map<string, ioBroker.State>;
		logs: string[];
	}> {
		const calls: Call[] = [];
		const { adapter, states, logs } = fakeAdapter();
		const dm = new DeviceManager(adapter, fakeClient(calls), false);
		await dm.sync(new Map(Object.entries(devices)));
		return { dm, calls, states, logs };
	}

	it('opens a Gen1 valve for the configured duration and closes all valves', async () => {
		const { dm, calls } = await setup({
			IC1: { service: 'lemonbeatd', tree: { ...online, device: { 0: { model_number: { vs: '31653' } } } } },
		});
		await dm.handleCommand('gardena-smart.0.devices.IC1.valve3.duration', cmd(12));
		await dm.handleCommand('gardena-smart.0.devices.IC1.valve3.open', cmd(true));
		await dm.handleCommand('gardena-smart.0.devices.IC1.closeAll', cmd(true));
		assert.deepEqual(calls, [
			{ op: 'write', device: 'IC1', path: 'lemonbeat/0/watering_timer_3', payload: { vi: 720 } },
			{ op: 'write', device: 'IC1', path: 'lemonbeat/0/command', payload: { vi: 22 } },
		]);
	});

	it('resets the valve errors of a Gen1 device', async () => {
		const { dm, calls } = await setup({
			WC1: { service: 'lemonbeatd', tree: { ...online, device: { 0: { model_number: { vs: '18869' } } } } },
		});
		await dm.handleCommand('gardena-smart.0.devices.WC1.info.resetErrors', cmd(true));
		assert.deepEqual(calls, [{ op: 'write', device: 'WC1', path: 'lemonbeat/0/command', payload: { vi: 36 } }]);
	});

	it('starts and stops a Gen2 valve with the WebSocket command source', async () => {
		const { dm, calls } = await setup({
			WC2: {
				service: 'lwm2mserver',
				tree: {
					...online,
					device: { 0: { model_number: { vs: '2812' } } },
					actuator: { 0: { state: { vi: 0 } } },
				},
			},
		});
		await dm.handleCommand('gardena-smart.0.devices.WC2.valve1.open', cmd(true));
		await dm.handleCommand('gardena-smart.0.devices.WC2.valve1.open', cmd(false));
		assert.deepEqual(calls[0], {
			op: 'execute',
			device: 'WC2',
			path: 'actuator/0/start',
			payload: { as: ["0='18',1='1800'"] },
		});
		assert.deepEqual(calls[1], {
			op: 'execute',
			device: 'WC2',
			path: 'actuator/0/stop',
			payload: { as: ["0='18'"] },
		});
	});

	it('does not send commands to offline devices', async () => {
		const { dm, calls, logs } = await setup({
			WC1: {
				service: 'lemonbeatd',
				tree: {
					connection_status: { 0: { online: { vb: false } } },
					device: { 0: { model_number: { vs: '18869' } } },
				},
			},
		});
		await dm.handleCommand('gardena-smart.0.devices.WC1.valve1.open', cmd(true));
		assert.deepEqual(calls, []);
		assert.equal(
			logs.some(l => l.includes('offline')),
			true,
		);
	});

	it('starts a LONA mower and parks a Gen1 mower until further notice', async () => {
		const { dm, calls } = await setup({
			M1: {
				service: 'lemonbeatd',
				tree: {
					...online,
					device: { 0: { model_number: { vs: '53988' } } },
					lemonbeat: { 0: { status: { vi: 7 } } },
				},
			},
		});
		await dm.handleCommand('gardena-smart.0.devices.M1.mower.duration', cmd(2));
		await dm.handleCommand('gardena-smart.0.devices.M1.mower.start', cmd(true));
		await dm.handleCommand('gardena-smart.0.devices.M1.mower.parkUntilFurtherNotice', cmd(true));
		assert.equal(calls[0].path, 'lemonbeat/0/mower_timer_with_distance');
		assert.deepEqual(Buffer.from((calls[0].payload as any).vo, 'base64'), Buffer.from([0, 0, 0, 0, 0, 120]));
		assert.deepEqual(Buffer.from((calls[1].payload as any).vo, 'base64'), Buffer.from([0xfa, 0x07, 12, 31, 22, 0]));
	});
});

describe('DeviceManager confirmation of commands', () => {
	const PUMP = 'gardena-smart.0.devices.P1.pump';
	const pumpTree = (timer = 0): Record<string, unknown> => ({
		...online,
		device: { 0: { model_number: { vs: '22538' } } },
		lemonbeat: {
			0: {
				watering_timer_1: { vi: timer },
				operating_mode: { vi: 0 },
				turn_on_pressure: { vf: 2 },
				dripping_alert: { vi: 2 },
			},
		},
	});
	const pumps = (timer?: number): Map<string, { service: 'lemonbeatd'; tree: Record<string, unknown> }> =>
		new Map([['P1', { service: 'lemonbeatd' as const, tree: pumpTree(timer) }]]);
	const pumpEvent = (payload: Record<string, unknown>): Parameters<DeviceManager['applyEvent']>[0] => ({
		op: 'update',
		entity: { device: 'P1', path: 'lemonbeat/0' },
		payload,
	});

	/**
	 * Device manager whose commands run `onSend` before the gateway answers.
	 *
	 * @param onSend what happens while the command is running
	 */
	function create(onSend: (dm: DeviceManager) => Promise<void> = async () => undefined): {
		dm: DeviceManager;
		calls: Call[];
		states: Map<string, ioBroker.State>;
		logs: string[];
		/** writes a command like a user: first the state, then the adapter is informed */
		write: (id: string, val: ioBroker.StateValue) => Promise<void>;
	} {
		const calls: Call[] = [];
		const { adapter, states, logs } = fakeAdapter();
		const client = fakeClient(calls);
		const dm = new DeviceManager(adapter, client, false);
		client.write = async (_s, device, path, payload) => {
			calls.push({ op: 'write', device, path, payload });
			await onSend(dm);
		};
		const write = async (id: string, val: ioBroker.StateValue): Promise<void> => {
			states.set(id, cmd(val));
			await dm.handleCommand(id, cmd(val));
		};
		return { dm, calls, states, logs, write };
	}

	it('writes the device value back when the gateway rejects a pump setting', async () => {
		const { dm, states, write } = create(async () => {
			throw new Error('Gateway rejected the request: test');
		});
		await dm.sync(pumps());
		for (const [name, val, actual] of [
			['operatingMode', 1, 0],
			['turnOnPressure', 2.5, 2],
			['drippingAlert', 1, 2],
			['on', true, false],
		] as const) {
			await write(`${PUMP}.${name}`, val);
			assert.deepEqual(states.get(`${PUMP}.${name}`), { val: actual, ack: true }, name);
		}
	});

	it('confirms a command that does not change the device value', async () => {
		const { dm, calls, states, write } = create();
		await dm.sync(pumps());
		for (const [name, val] of [
			['on', false],
			['operatingMode', 0],
			['turnOnPressure', 2],
			['drippingAlert', 2],
		] as const) {
			await write(`${PUMP}.${name}`, val);
			assert.deepEqual(states.get(`${PUMP}.${name}`), { val, ack: true }, name);
		}
		assert.equal(calls.length, 4);
	});

	it('confirms an unchanged pressure that the pump reports with rounding errors', async () => {
		const { dm, states, write } = create();
		const id = `${PUMP}.turnOnPressure`;
		await dm.sync(pumps());
		await dm.applyEvent(pumpEvent({ turn_on_pressure: { vf: 2.700000048 } }));
		await write(id, 2.7);
		assert.deepEqual(states.get(id), { val: 2.7, ack: true });
		await write(id, 2.8);
		assert.deepEqual(states.get(id), { val: 2.8, ack: false });
	});

	it('waits for the event when the device value changes', async () => {
		const { dm, states, write } = create();
		await dm.sync(pumps());
		await write(`${PUMP}.on`, true);
		assert.deepEqual(states.get(`${PUMP}.on`), { val: true, ack: false });
		await dm.applyEvent(pumpEvent({ watering_timer_1: { vi: 1800 } }));
		assert.deepEqual(states.get(`${PUMP}.on`), { val: true, ack: true });
	});

	it('keeps the value of an event that arrives before the answer', async () => {
		const { dm, states, write } = create(async manager => {
			await manager.applyEvent(pumpEvent({ watering_timer_1: { vi: 1800, ts: 1700000000 } }));
		});
		await dm.sync(pumps());
		await write(`${PUMP}.on`, false);
		assert.deepEqual(states.get(`${PUMP}.on`), { val: true, ack: true, ts: 1700000000000 });
	});

	it('keeps the value of an event that arrives after the confirmation', async () => {
		const { dm, states, write } = create();
		await dm.sync(pumps());
		await write(`${PUMP}.on`, false);
		await dm.applyEvent(pumpEvent({ watering_timer_1: { vi: 1800 } }));
		assert.deepEqual(states.get(`${PUMP}.on`), { val: true, ack: true });
	});

	it('does not overwrite a newer command', async () => {
		const { dm, states, write } = create(async () => {
			states.set(`${PUMP}.on`, cmd(false));
		});
		await dm.sync(pumps(1800));
		await write(`${PUMP}.on`, true);
		assert.deepEqual(states.get(`${PUMP}.on`), cmd(false));
	});

	it('uses the values of a discovery that ran while the command was waiting', async () => {
		const { dm, states, write } = create(async manager => {
			await manager.sync(pumps(1800));
			throw new Error('Gateway did not answer within 30 s');
		});
		await dm.sync(pumps(0));
		await write(`${PUMP}.on`, false);
		assert.deepEqual(states.get(`${PUMP}.on`), { val: true, ack: true });
	});

	it('writes the last known value back when a command cannot be sent', async () => {
		const { dm, calls, states } = create();
		await dm.sync(pumps());
		states.set(`${PUMP}.on`, cmd(true));
		await dm.restoreState(`${PUMP}.on`);
		assert.deepEqual(states.get(`${PUMP}.on`), { val: false, ack: true });
		assert.deepEqual(calls, []);
	});

	it('sets the value of a device the gateway no longer knows to unknown', async () => {
		const { dm, states, logs, write } = create();
		const old = 'gardena-smart.0.devices.OLD';
		const { adapter } = dm as unknown as { adapter: ioBroker.Adapter };
		await adapter.extendObject(`${old}.valve1.open`, { type: 'state', common: { read: true } });
		await adapter.extendObject(`${old}.info.identify`, { type: 'state', common: { read: false } });
		// before the first discovery the device may just not be read yet
		await write(`${old}.valve1.open`, true);
		assert.deepEqual(states.get(`${old}.valve1.open`), cmd(true));
		await dm.sync(pumps());
		await write(`${old}.valve1.open`, true);
		assert.deepEqual(states.get(`${old}.valve1.open`), { val: null, ack: true });
		await write(`${old}.info.identify`, true);
		assert.deepEqual(states.get(`${old}.info.identify`), cmd(true));
		assert.equal(logs.filter(l => l.startsWith('Unknown device OLD')).length, 3);
	});

	it('does not send a button time that is no number', async () => {
		const id = 'gardena-smart.0.devices.WC1.valve1.buttonTime';
		const { dm, calls, states, write } = create();
		await dm.sync(
			new Map([
				[
					'WC1',
					{
						service: 'lemonbeatd' as const,
						tree: {
							...online,
							device: { 0: { model_number: { vs: '18869' } } },
							lemonbeat: { 0: { button_config_time: { vi: 1800 } } },
						},
					},
				],
			]),
		);
		for (const val of ['abc', '', null]) {
			await write(id, val);
			assert.deepEqual(states.get(id), { val: 30, ack: true });
		}
		assert.equal(calls.length, 0);
		await write(id, '30');
		assert.deepEqual(states.get(id), { val: 30, ack: true });
		await write(id, -5);
		await write(id, 5000);
		assert.deepEqual(
			calls.map(c => c.payload),
			[{ vi: 1800 }, { vi: 0 }, { vi: 36000 }],
		);
	});
});

describe('DeviceManager durations', () => {
	const POWER = 'gardena-smart.0.devices.PA1.power';
	const power = new Map([
		[
			'PA1',
			{
				service: 'lemonbeatd' as const,
				tree: {
					...online,
					device: { 0: { model_number: { vs: '35279' } } },
					lemonbeat: { 0: { power_timer: { vi: 0 } } },
				},
			},
		],
	]);

	it('confirms the time that is really used, also without the device', async () => {
		const { adapter, states } = fakeAdapter();
		const dm = new DeviceManager(adapter, fakeClient([]), false);
		for (const [channel, val, used] of [
			['power', 90, 90],
			['power', 1440, 600],
			['mower', 1440, 600],
			['valve1', 0.5, 0.5],
			['valve1', '12', 12],
			['valve1', 'abc', 30],
			['pump', -5, 30],
			['power', 0, 60],
			['mower', '', 60],
			['power', null, 60],
			['power', true, 60],
		] as const) {
			const id = `gardena-smart.0.devices.X.${channel}.duration`;
			await dm.handleCommand(id, cmd(val));
			assert.deepEqual(states.get(id), { val: used, ack: true }, `${channel} ${String(val)}`);
		}
	});

	it('switches on for at most 10 hours', async () => {
		const calls: Call[] = [];
		const { adapter, states } = fakeAdapter();
		const dm = new DeviceManager(adapter, fakeClient(calls), false);
		await dm.sync(power);
		// value stored by an older version
		states.set(`${POWER}.duration`, { val: 1440, ack: true } as ioBroker.State);
		await dm.handleCommand(`${POWER}.on`, cmd(true));
		assert.deepEqual(calls[0].payload, { vi: 36000 });
	});

	it('confirms a duration written while the adapter was not running', async () => {
		const { adapter, states } = fakeAdapter();
		states.set(`${POWER}.duration`, cmd(90));
		await new DeviceManager(adapter, fakeClient([]), false).sync(power);
		assert.deepEqual(states.get(`${POWER}.duration`), { val: 90, ack: true });
	});

	it('leaves a confirmed duration alone and sets the default only once', async () => {
		const { adapter, states } = fakeAdapter();
		const calls: Call[] = [];
		await new DeviceManager(adapter, fakeClient(calls), false).sync(power);
		assert.deepEqual(states.get(`${POWER}.duration`), { val: 60, ack: true });
		const stored = { val: 90, ack: true } as ioBroker.State;
		states.set(`${POWER}.duration`, stored);
		await new DeviceManager(adapter, fakeClient(calls), false).sync(power);
		assert.equal(states.get(`${POWER}.duration`), stored);
		assert.deepEqual(calls, []);
	});
});

describe('DeviceManager names from the cloud', () => {
	it('takes over the app name only while the automatic name is unchanged', async () => {
		const { adapter } = fakeAdapter();
		const dm = new DeviceManager(adapter, fakeClient([]), false);
		const tree = (serial: string): Record<string, unknown> => ({
			device: {
				0: {
					device_type: { vs: 'Water Control' },
					serial_number: { vs: serial },
					model_number: { vs: '18869' },
				},
			},
		});
		await dm.sync(
			new Map([
				['A', { service: 'lemonbeatd' as const, tree: tree('111') }],
				['B', { service: 'lemonbeatd' as const, tree: tree('222') }],
			]),
		);
		await adapter.extendObject('devices.A', { common: { name: 'Water Control 111' } });
		await adapter.extendObject('devices.B', { common: { name: 'Mein Name' } });
		const names = new Map([
			['111', 'Vorgarten'],
			['222', 'Terrasse'],
		]);
		assert.equal(await dm.applyNames(names), 1);
		assert.equal((await adapter.getObjectAsync('devices.A'))?.common.name, 'Vorgarten');
		assert.equal((await adapter.getObjectAsync('devices.B'))?.common.name, 'Mein Name');
		assert.equal(await dm.applyNames(names), 0);
	});
});

describe('serialFromDeviceId', () => {
	it('decodes the serial number from the SGTIN-96 device id', () => {
		assert.equal(serialFromDeviceId('3034F8EE90126D400003C557'), '00247127');
		assert.equal(serialFromDeviceId('3034F8EE9012980000057BA5'), '00359333');
		assert.equal(serialFromDeviceId('not-an-epc'), null);
	});
});

describe('DeviceManager objects', () => {
	it('gives existing objects the current role and keeps their custom settings', async () => {
		const { adapter } = fakeAdapter();
		const custom = { 'history.0': { enabled: true } };
		await adapter.extendObject('devices.A.info.serial', {
			type: 'state',
			common: { role: 'text', custom },
		});
		const dm = new DeviceManager(adapter, fakeClient([]), false);
		const tree = {
			device: { 0: { device_type: { vs: 'Water Control' }, model_number: { vs: '18869' } } },
		};
		await dm.sync(new Map([['A', { service: 'lemonbeatd' as const, tree }]]));
		const obj = await adapter.getObjectAsync('devices.A.info.serial');
		assert.equal(obj?.common.role, 'info.serial');
		assert.deepEqual(obj?.common.custom, custom);
	});
});

describe('DeviceManager cleanup', () => {
	it('removes states the adapter no longer creates', async () => {
		const { adapter } = fakeAdapter();
		const dm = new DeviceManager(adapter, fakeClient([]), false);
		await adapter.extendObject('devices.A.valve1.pauseSchedule', { type: 'state', common: { name: 'old' } });
		await dm.sync(
			new Map([
				[
					'A',
					{
						service: 'lemonbeatd' as const,
						tree: {
							device: { 0: { device_type: { vs: 'Water Control' }, model_number: { vs: '18869' } } },
						},
					},
				],
			]),
		);
		assert.equal(await adapter.getObjectAsync('devices.A.valve1.pauseSchedule'), null);
	});
});
