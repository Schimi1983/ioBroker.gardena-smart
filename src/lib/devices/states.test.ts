import assert from 'node:assert/strict';
import { MODEL_KINDS } from './models';
import {
	DEVICE_COMMANDS,
	type DeviceSnapshot,
	buildDevice,
	buildRawStates,
	deviceName,
	firmwareVersion,
	wateringEnd,
} from './states';

const f = (v: Record<string, unknown>): Record<string, unknown> => ({ ...v, ts: 1700000000 });

function waterControl1(timer: number): DeviceSnapshot {
	return {
		id: 'WC1',
		kind: 'waterControl1',
		service: 'lemonbeatd',
		tree: {
			connection_status: { 0: { online: f({ vb: true }) } },
			device: {
				0: {
					device_type: f({ vs: 'Water Control' }),
					serial_number: f({ vs: '00012345' }),
					model_number: f({ vs: '18869' }),
					software_version: f({ vs: '2.5.0' }),
				},
			},
			lemonbeat: {
				0: {
					battery_level: f({ vi: 86 }),
					ambient_temperature: f({ vi: 18 }),
					frost_warning: f({ vi: 0 }),
					rf_link_quality: f({ vi: 100 }),
					button_config_time: f({ vi: 1800 }),
					valve_error_1: f({ vi: 0 }),
					watering_timer_1: f({ vi: timer }),
				},
			},
		},
	};
}

describe('device states', () => {
	it('builds a Gen1 Water Control', () => {
		const dev = waterControl1(0);
		assert.equal(deviceName(dev), 'Water Control 00012345');
		const { channels, states } = buildDevice(dev);
		const byId = Object.fromEntries(states.map(s => [s.id, s]));
		assert.deepEqual(
			channels.map(c => c.id),
			['info', 'valve1'],
		);
		assert.equal(byId['info.unreach'].value, false);
		assert.equal(byId['info.battery'].value, 86);
		assert.equal(byId['info.battery'].common.role, 'value.battery');
		assert.equal(byId['info.temperature'].common.unit, '°C');
		assert.equal(byId['info.frostWarning'].value, false);
		assert.equal(byId['valve1.open'].value, false);
		assert.equal(byId['valve1.open'].common.role, 'switch');
		assert.equal(byId['valve1.source'].value, 'off');
		assert.equal(byId['valve1.buttonTime'].value, 30);
		assert.equal(byId['valve1.duration'].value, undefined);
		assert.equal(byId['valve1.open'].ts, 1700000000000);
	});

	it('shows valve errors and firmware updates as plain text and offers a reset', () => {
		const dev = waterControl1(0);
		(dev.tree.lemonbeat as any)[0].valve_error_1 = f({ vi: 2 });
		dev.tree.firmware_update = { 0: { state: f({ vi: 1 }), update_result: f({ vi: 8 }) } };
		const byId = Object.fromEntries(buildDevice(dev).states.map(s => [s.id, s]));
		const error = byId['valve1.error'];
		assert.equal(error.value, 2);
		assert.equal((error.common.states as Record<number, string>)[2], 'frost prevents starting');
		assert.equal(byId['info.resetErrors'].common.role, 'button');
		assert.equal(byId['info.firmwareUpdate'].value, 1);
		assert.equal((byId['info.firmwareUpdate'].common.states as Record<number, string>)[1], 'downloading');
		assert.equal((byId['info.firmwareUpdateResult'].common.states as Record<number, string>)[8], 'update failed');
	});

	it('has no firmware update states when the device does not report them', () => {
		const ids = buildDevice(waterControl1(0)).states.map(s => s.id);
		assert.ok(!ids.includes('info.firmwareUpdate'));
		assert.ok(!ids.includes('info.firmwareUpdateResult'));
	});

	it('detects manual and scheduled watering', () => {
		const manual = Object.fromEntries(buildDevice(waterControl1(600)).states.map(s => [s.id, s.value]));
		assert.equal(manual['valve1.open'], true);
		assert.equal(manual['valve1.source'], 'manual');
		const scheduled = Object.fromEntries(buildDevice(waterControl1(-600)).states.map(s => [s.id, s.value]));
		assert.equal(scheduled['valve1.source'], 'schedule');
	});

	it('builds a Gen2 Water Control with actuator instances', () => {
		const dev: DeviceSnapshot = {
			id: 'WC2',
			kind: 'waterControl2',
			service: 'lwm2mserver',
			tree: {
				sg_common: { 0: { name: f({ vs: 'Hochbeet' }) } },
				device: { 0: { battery_level: f({ vi: 50 }) } },
				temperature: { 0: { sensor_value: f({ vf: 3.25 }) } },
				connectivity_monitoring: { 0: { link_quality: f({ vi: 1 }) } },
				actuator: {
					0: {
						state: f({ vi: 2 }),
						available: f({ vb: true }),
						error: f({ vi: 0 }),
						default_duration_seconds: f({ vi: 600 }),
					},
				},
			},
		};
		assert.equal(deviceName(dev), 'Hochbeet');
		const { states } = buildDevice(dev);
		const byId = Object.fromEntries(states.map(s => [s.id, s.value]));
		assert.equal(byId['valve1.open'], true);
		assert.equal(byId['valve1.state'], 2);
		assert.equal(byId['valve1.buttonTime'], 10);
		assert.equal(states.find(s => s.id === 'valve1.buttonTime')?.common.role, 'level.setting.timer');
		assert.equal(states.find(s => s.id === 'valve1.duration')?.common.role, 'level.timer');
		assert.equal(byId['info.signal'], 50);
		assert.equal(byId['info.temperature'], 3.3);
		assert.equal(byId['info.frostWarning'], true);
	});

	it('shows Gen2 valve and mower errors as plain text', () => {
		const wc2: DeviceSnapshot = {
			id: 'WC2',
			kind: 'waterControl2',
			service: 'lwm2mserver',
			tree: { actuator: { 0: { state: f({ vi: 0 }), error: f({ vi: 7 }) } } },
		};
		const valve = buildDevice(wc2).states.find(s => s.id === 'valve1.error');
		assert.equal(valve?.value, 7);
		assert.equal((valve?.common.states as Record<number, string>)[7], 'short circuit');

		const mower2: DeviceSnapshot = {
			id: 'M2',
			kind: 'mower2',
			service: 'lwm2mserver',
			tree: { mower_app: { 0: { activity: f({ vi: 0 }), state: f({ vi: 0 }), error: f({ vi: 9 }) } } },
		};
		const error = buildDevice(mower2).states.find(s => s.id === 'mower.error');
		assert.equal(error?.value, 9);
		assert.equal((error?.common.states as Record<number, string>)[9], 'trapped');
		assert.equal((error?.common.states as Record<number, string>)[161], 'no charging station signal');

		const mower1: DeviceSnapshot = {
			id: 'M1',
			kind: 'mower1',
			service: 'lemonbeatd',
			tree: { lemonbeat: { 0: { status: f({ vi: 0 }), last_error_code: f({ vi: 2 }) } } },
		};
		const last = buildDevice(mower1).states.find(s => s.id === 'mower.lastErrorCode');
		assert.equal((last?.common.states as Record<number, string>)[2], 'no loop signal');
	});

	it('builds a Gen1 Sensor', () => {
		const dev: DeviceSnapshot = {
			id: 'S1',
			kind: 'sensor1',
			service: 'lemonbeatd',
			tree: {
				lemonbeat: {
					0: {
						soil_humidity: f({ vi: 42 }),
						soil_temperature: f({ vi: 12 }),
						light: f({ vi: 1000 }),
						ambient_temperature: f({ vi: 9 }),
					},
				},
			},
		};
		const byId = Object.fromEntries(buildDevice(dev).states.map(s => [s.id, s]));
		assert.equal(byId['sensor.soilMoisture'].value, 42);
		assert.equal(byId['sensor.soilMoisture'].common.role, 'value.humidity');
		assert.equal(byId['sensor.light'].common.role, 'value.brightness');
		assert.equal(byId['sensor.measure'].common.role, 'button');
	});

	it('creates raw states with safe ids', () => {
		const raw = buildRawStates(waterControl1(0));
		const ids = raw.map(r => r.id);
		assert.ok(ids.includes('raw.lemonbeat.0.battery_level'));
		assert.equal(
			ids.every(id => /^[A-Za-z0-9_.-]+$/.test(id)),
			true,
		);
	});
});

describe('wateringEnd', () => {
	it('adds the remaining seconds to the time stamp', () => {
		assert.equal(wateringEnd(57, 1_795_458_351_000), 1_795_458_408_000);
		assert.equal(wateringEnd(0, 1_795_458_351_000), 0);
		assert.equal(wateringEnd(null, 1_795_458_351_000), null);
	});
});

describe('pump settings', () => {
	it('offers switch-on pressure, dripping alert and counter reset', () => {
		const dev: DeviceSnapshot = {
			id: 'P1',
			kind: 'pump',
			service: 'lemonbeatd',
			tree: {
				device: { 0: { model_number: f({ vs: '22538' }) } },
				lemonbeat: {
					0: {
						watering_timer_1: f({ vi: 0 }),
						pump_on_off: f({ vi: 0 }),
						turn_on_pressure: f({ vf: 2.5 }),
						dripping_alert: f({ vi: 1 }),
						flow_since_last_reset: f({ vi: 12 }),
						operating_mode: f({ vi: 1 }),
					},
				},
			},
		};
		const byId = Object.fromEntries(buildDevice(dev).states.map(s => [s.id, s]));
		assert.equal(byId['pump.turnOnPressure'].value, 2.5);
		assert.equal(byId['pump.turnOnPressure'].common.write, true);
		assert.equal(byId['pump.turnOnPressure'].common.unit, 'bar');
		assert.equal(byId['pump.drippingAlert'].value, 1);
		assert.equal((byId['pump.drippingAlert'].common.states as Record<number, string>)[1], '2 min');
		assert.equal(byId['pump.resetWaterCounter'].common.role, 'button');
	});
});

describe('firmwareVersion', () => {
	it('extracts the version of the pending package', () => {
		assert.equal(firmwareVersion('GARDENA_SwPkg_WC_1.2_xyz'), '1.2');
		assert.equal(firmwareVersion('sileno-gen2-1.3.2+0'), '1.3.2');
		assert.equal(firmwareVersion(''), '');
		assert.equal(firmwareVersion(null), '');
	});

	it('creates info.firmwareAvailable only when the device reports it', () => {
		const dev = waterControl1(0);
		assert.ok(
			!buildDevice(dev)
				.states.map(s => s.id)
				.includes('info.firmwareAvailable'),
		);
		dev.tree.firmware_update = { 0: { pkg_version: f({ vs: '' }) } };
		const state = buildDevice(dev).states.find(s => s.id === 'info.firmwareAvailable');
		assert.equal(state?.value, '');
	});

	/** Tree that contains every resource, so that all optional states are built. */
	const fullTree = (): Record<string, any> => {
		const level = (depth: number): any =>
			new Proxy({}, { get: (_t, key) => (key === '_urn' ? undefined : depth ? level(depth - 1) : f({ vi: 1 })) });
		return level(2);
	};
	const kinds = [...new Set(Object.values(MODEL_KINDS))];

	it('subscribes to every writable state of every device type', () => {
		const writable = new Set<string>();
		for (const kind of kinds) {
			const service = /2$/.test(kind) && kind !== 'sensor2' ? 'lwm2mserver' : 'lemonbeatd';
			for (const spec of buildDevice({ id: 'X', kind, service, tree: fullTree() }).states) {
				if (spec.common.write) {
					writable.add(spec.id.split('.').pop() as string);
				}
			}
		}
		assert.deepEqual([...writable].sort(), [...DEVICE_COMMANDS].sort());
	});

	it('names all objects in every language of ioBroker', () => {
		const languages = ['de', 'en', 'es', 'fr', 'it', 'nl', 'pl', 'pt', 'ru', 'uk', 'zh-cn'];
		for (const kind of kinds) {
			const service = /2$/.test(kind) && kind !== 'sensor2' ? 'lwm2mserver' : 'lemonbeatd';
			const { channels, states } = buildDevice({ id: 'X', kind, service, tree: fullTree() });
			for (const [id, name] of [
				...channels.map(c => [c.id, c.name] as const),
				...states.map(s => [s.id, s.common.name] as const),
			]) {
				assert.deepEqual(Object.keys(name).sort(), languages, `${kind} ${id}`);
				assert.equal(Object.values(name).every(Boolean), true, `${kind} ${id}: empty name`);
			}
		}
	});

	it('uses roles that fit to type, read and write', () => {
		for (const kind of kinds) {
			const service = /2$/.test(kind) && kind !== 'sensor2' ? 'lwm2mserver' : 'lemonbeatd';
			const { channels, states } = buildDevice({ id: 'X', kind, service, tree: fullTree() });
			const ids = states.map(s => s.id.toLowerCase());
			assert.equal(new Set(ids).size, ids.length, `${kind}: duplicate ids`);
			for (const { id, common } of states) {
				const actual = [common.type, !!common.read, !!common.write].join();
				const expected: Record<string, string> = {
					indicator: 'boolean,true,false',
					value: 'number,true,false',
					switch: 'boolean,true,true',
					level: 'number,true,true',
					button: 'boolean,false,true',
				};
				const want = expected[common.role.split('.')[0]];
				if (want) {
					assert.equal(actual, want, `${kind} ${id} (${common.role})`);
				}
				if (id.includes('.')) {
					assert.ok(channels.map(c => c.id).includes(id.split('.')[0]), `${kind} ${id}`);
				}
			}
		}
	});

	it('uses the detailed roles for device data, pump and button time', () => {
		const expected: Record<string, string> = {
			'info.model': 'info.model',
			'info.serial': 'info.serial',
			'info.firmware': 'info.firmware',
			'pump.on': 'switch.pump',
			// a setting of the device, only "duration" is the timer of the channel
			'valve1.buttonTime': 'level.setting.timer',
			'valve1.duration': 'level.timer',
		};
		const found = new Set<string>();
		for (const kind of kinds) {
			const service = /2$/.test(kind) && kind !== 'sensor2' ? 'lwm2mserver' : 'lemonbeatd';
			const { states } = buildDevice({ id: 'X', kind, service, tree: fullTree() });
			for (const { id, common } of states) {
				if (expected[id]) {
					assert.equal(common.role, expected[id], `${kind} ${id}`);
					found.add(id);
				}
			}
		}
		assert.deepEqual([...found].sort(), Object.keys(expected).sort());
	});
});
