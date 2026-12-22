import { expect } from 'chai';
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
		expect(deviceName(dev)).to.equal('Water Control 00012345');
		const { channels, states } = buildDevice(dev);
		const byId = Object.fromEntries(states.map(s => [s.id, s]));
		expect(channels.map(c => c.id)).to.deep.equal(['info', 'valve1']);
		expect(byId['info.unreach'].value).to.equal(false);
		expect(byId['info.battery'].value).to.equal(86);
		expect(byId['info.battery'].common.role).to.equal('value.battery');
		expect(byId['info.temperature'].common.unit).to.equal('°C');
		expect(byId['info.frostWarning'].value).to.equal(false);
		expect(byId['valve1.open'].value).to.equal(false);
		expect(byId['valve1.open'].common.role).to.equal('switch');
		expect(byId['valve1.source'].value).to.equal('off');
		expect(byId['valve1.buttonTime'].value).to.equal(30);
		expect(byId['valve1.duration'].value).to.equal(undefined);
		expect(byId['valve1.open'].ts).to.equal(1700000000000);
	});

	it('shows valve errors and firmware updates as plain text and offers a reset', () => {
		const dev = waterControl1(0);
		(dev.tree.lemonbeat as any)[0].valve_error_1 = f({ vi: 2 });
		dev.tree.firmware_update = { 0: { state: f({ vi: 1 }), update_result: f({ vi: 8 }) } };
		const byId = Object.fromEntries(buildDevice(dev).states.map(s => [s.id, s]));
		const error = byId['valve1.error'];
		expect(error.value).to.equal(2);
		expect((error.common.states as Record<number, string>)[2]).to.equal('frost prevents starting');
		expect(byId['info.resetErrors'].common.role).to.equal('button');
		expect(byId['info.firmwareUpdate'].value).to.equal(1);
		expect((byId['info.firmwareUpdate'].common.states as Record<number, string>)[1]).to.equal('downloading');
		expect((byId['info.firmwareUpdateResult'].common.states as Record<number, string>)[8]).to.equal(
			'update failed',
		);
	});

	it('has no firmware update states when the device does not report them', () => {
		const ids = buildDevice(waterControl1(0)).states.map(s => s.id);
		expect(ids).to.not.include('info.firmwareUpdate');
		expect(ids).to.not.include('info.firmwareUpdateResult');
	});

	it('detects manual and scheduled watering', () => {
		const manual = Object.fromEntries(buildDevice(waterControl1(600)).states.map(s => [s.id, s.value]));
		expect(manual['valve1.open']).to.equal(true);
		expect(manual['valve1.source']).to.equal('manual');
		const scheduled = Object.fromEntries(buildDevice(waterControl1(-600)).states.map(s => [s.id, s.value]));
		expect(scheduled['valve1.source']).to.equal('schedule');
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
		expect(deviceName(dev)).to.equal('Hochbeet');
		const byId = Object.fromEntries(buildDevice(dev).states.map(s => [s.id, s.value]));
		expect(byId['valve1.open']).to.equal(true);
		expect(byId['valve1.state']).to.equal(2);
		expect(byId['valve1.buttonTime']).to.equal(10);
		expect(byId['info.signal']).to.equal(50);
		expect(byId['info.temperature']).to.equal(3.3);
		expect(byId['info.frostWarning']).to.equal(true);
	});

	it('shows Gen2 valve and mower errors as plain text', () => {
		const wc2: DeviceSnapshot = {
			id: 'WC2',
			kind: 'waterControl2',
			service: 'lwm2mserver',
			tree: { actuator: { 0: { state: f({ vi: 0 }), error: f({ vi: 7 }) } } },
		};
		const valve = buildDevice(wc2).states.find(s => s.id === 'valve1.error');
		expect(valve?.value).to.equal(7);
		expect((valve?.common.states as Record<number, string>)[7]).to.equal('short circuit');

		const mower2: DeviceSnapshot = {
			id: 'M2',
			kind: 'mower2',
			service: 'lwm2mserver',
			tree: { mower_app: { 0: { activity: f({ vi: 0 }), state: f({ vi: 0 }), error: f({ vi: 9 }) } } },
		};
		const error = buildDevice(mower2).states.find(s => s.id === 'mower.error');
		expect(error?.value).to.equal(9);
		expect((error?.common.states as Record<number, string>)[9]).to.equal('trapped');
		expect((error?.common.states as Record<number, string>)[161]).to.equal('no charging station signal');

		const mower1: DeviceSnapshot = {
			id: 'M1',
			kind: 'mower1',
			service: 'lemonbeatd',
			tree: { lemonbeat: { 0: { status: f({ vi: 0 }), last_error_code: f({ vi: 2 }) } } },
		};
		const last = buildDevice(mower1).states.find(s => s.id === 'mower.lastErrorCode');
		expect((last?.common.states as Record<number, string>)[2]).to.equal('no loop signal');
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
		expect(byId['sensor.soilMoisture'].value).to.equal(42);
		expect(byId['sensor.soilMoisture'].common.role).to.equal('value.humidity');
		expect(byId['sensor.light'].common.role).to.equal('value.brightness');
		expect(byId['sensor.measure'].common.role).to.equal('button');
	});

	it('creates raw states with safe ids', () => {
		const raw = buildRawStates(waterControl1(0));
		const ids = raw.map(r => r.id);
		expect(ids).to.include('raw.lemonbeat.0.battery_level');
		expect(ids.every(id => /^[A-Za-z0-9_.-]+$/.test(id))).to.equal(true);
	});
});

describe('wateringEnd', () => {
	it('adds the remaining seconds to the time stamp', () => {
		expect(wateringEnd(57, 1_795_458_351_000)).to.equal(1_795_458_408_000);
		expect(wateringEnd(0, 1_795_458_351_000)).to.equal(0);
		expect(wateringEnd(null, 1_795_458_351_000)).to.equal(null);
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
		expect(byId['pump.turnOnPressure'].value).to.equal(2.5);
		expect(byId['pump.turnOnPressure'].common.write).to.equal(true);
		expect(byId['pump.turnOnPressure'].common.unit).to.equal('bar');
		expect(byId['pump.drippingAlert'].value).to.equal(1);
		expect((byId['pump.drippingAlert'].common.states as Record<number, string>)[1]).to.equal('2 min');
		expect(byId['pump.resetWaterCounter'].common.role).to.equal('button');
	});
});

describe('firmwareVersion', () => {
	it('extracts the version of the pending package', () => {
		expect(firmwareVersion('GARDENA_SwPkg_WC_1.2_xyz')).to.equal('1.2');
		expect(firmwareVersion('sileno-gen2-1.3.2+0')).to.equal('1.3.2');
		expect(firmwareVersion('')).to.equal('');
		expect(firmwareVersion(null)).to.equal('');
	});

	it('creates info.firmwareAvailable only when the device reports it', () => {
		const dev = waterControl1(0);
		expect(buildDevice(dev).states.map(s => s.id)).to.not.include('info.firmwareAvailable');
		dev.tree.firmware_update = { 0: { pkg_version: f({ vs: '' }) } };
		const state = buildDevice(dev).states.find(s => s.id === 'info.firmwareAvailable');
		expect(state?.value).to.equal('');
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
		expect([...writable].sort()).to.deep.equal([...DEVICE_COMMANDS].sort());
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
				expect(Object.keys(name).sort(), `${kind} ${id}`).to.deep.equal(languages);
				expect(Object.values(name).every(Boolean), `${kind} ${id}: empty name`).to.equal(true);
			}
		}
	});

	it('uses roles that fit to type, read and write', () => {
		for (const kind of kinds) {
			const service = /2$/.test(kind) && kind !== 'sensor2' ? 'lwm2mserver' : 'lemonbeatd';
			const { channels, states } = buildDevice({ id: 'X', kind, service, tree: fullTree() });
			const ids = states.map(s => s.id.toLowerCase());
			expect(new Set(ids).size, `${kind}: duplicate ids`).to.equal(ids.length);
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
					expect(actual, `${kind} ${id} (${common.role})`).to.equal(want);
				}
				if (id.includes('.')) {
					expect(
						channels.map(c => c.id),
						`${kind} ${id}`,
					).to.include(id.split('.')[0]);
				}
			}
		}
	});
});
