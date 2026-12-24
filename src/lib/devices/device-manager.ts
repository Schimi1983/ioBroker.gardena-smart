import type { GatewayClient } from '../local/gateway-client';
import { type GatewayEvent, deleteAtPath, encodeStringArray, mergeAtPath } from '../local/protocol';
import { GEN1_COMMAND, GEN2_COMMAND_SOURCE, MODEL_KINDS } from './models';
import { translatedName } from './names';
import { fieldValue, getField } from '../local/protocol';
import { type DeviceSnapshot, type StateSpec, buildDevice, buildRawStates, deviceName } from './states';

/**
 * Serial number encoded in the local device id (fallback when a device reports another serial).
 *
 * @param id local device id
 * @returns serial number or null if the id is no SGTIN-96
 */
export function serialFromDeviceId(id: string): string | null {
	// The gateway names devices by their SGTIN-96 EPC (24 hex digits). The last 38 bits are the
	// serial number the GARDENA app/cloud shows, padded to 8 digits (verified: 3034F8EE90126D400003C557 → 00247127).
	if (!/^30[0-9A-Fa-f]{22}$/.test(id)) {
		return null;
	}
	const serial = BigInt(`0x${id}`) & ((1n << 38n) - 1n);
	return serial.toString().padStart(8, '0');
}

/** Root folder of all devices */
export const DEVICES_FOLDER = 'devices';

/** Maximum watering / switch-on time the gateway accepts: 10 hours */
const MAX_SECONDS = 36_000;

/**
 * Number written by the user. Empty values are no number (`Number('')` and `Number(null)` would be 0).
 *
 * @param val written value
 * @returns the number or NaN
 */
function toNumber(val: ioBroker.StateValue): number {
	return val === null || String(val).trim() === '' ? NaN : Number(val);
}

/**
 * Minutes that are really used for a `duration` state.
 *
 * @param val stored or written value
 * @param defaultMinutes used when the value is no positive number
 */
function usableMinutes(val: ioBroker.StateValue, defaultMinutes: number): number {
	const minutes = typeof val === 'boolean' ? NaN : toNumber(val);
	return minutes > 0 ? Math.min(MAX_SECONDS / 60, minutes) : defaultMinutes;
}

/**
 * Keeps the data of all devices, creates the ioBroker objects and executes commands.
 */
export class DeviceManager {
	private readonly devices = new Map<string, DeviceSnapshot>();
	/** ids of objects already created/updated in this adapter run */
	private readonly knownObjects = new Set<string>();
	/** the gateway has reported its devices at least once */
	private synced = false;

	/**
	 * @param adapter adapter instance
	 * @param client connection to the gateway
	 * @param rawStates also create states for all raw values (expert option)
	 */
	public constructor(
		private readonly adapter: ioBroker.Adapter,
		private readonly client: GatewayClient,
		private readonly rawStates: boolean,
	) {}

	/** Number of known devices */
	public get count(): number {
		return this.devices.size;
	}

	/**
	 * Takes over the result of a discovery and updates all devices.
	 *
	 * @param discovered devices reported by the gateway
	 */
	public async sync(
		discovered: Map<string, { service: 'lemonbeatd' | 'lwm2mserver'; tree: Record<string, unknown> }>,
	): Promise<void> {
		await this.ensureObject(DEVICES_FOLDER, {
			type: 'folder',
			common: { name: translatedName('Devices') },
			native: {},
		});
		for (const [id, { service, tree }] of discovered) {
			const modelNumber = String((tree as any)?.device?.['0']?.model_number?.vs ?? '');
			const kind = MODEL_KINDS[modelNumber] ?? 'unknown';
			if (kind === 'unknown') {
				this.adapter.log.info(
					`Device ${id} with model number ${modelNumber || '?'} is not supported yet, only general information is shown. ` +
						'Please open an issue on GitHub with the "raw" values (enable "raw values" in the settings).',
				);
			}
			const dev: DeviceSnapshot = { id, kind, service, tree };
			this.devices.set(id, dev);
			await this.updateDevice(dev, true);
		}
		// an empty list may also mean that the gateway did not answer
		this.synced ||= discovered.size > 0;
	}

	/**
	 * Applies an event pushed by the gateway.
	 *
	 * @param event gateway event
	 * @returns false if the device is unknown (a new discovery is needed)
	 */
	public async applyEvent(event: GatewayEvent): Promise<boolean> {
		const deviceId = event.entity.device;
		if (!deviceId) {
			return true;
		}
		const dev = this.devices.get(deviceId);
		if (!dev) {
			return false;
		}
		if (event.op === 'delete') {
			deleteAtPath(dev.tree, event.entity.path);
		} else if (event.payload) {
			mergeAtPath(dev.tree, event.entity.path, event.payload, event.op === 'overwrite');
		}
		await this.updateDevice(dev, false);
		return true;
	}

	/**
	 * Takes over the names from the GARDENA app (matched by serial number). A name the user has changed in
	 * ioBroker is kept: only the automatically created name (type + serial number) is replaced.
	 *
	 * @param namesBySerial device name per serial number
	 * @returns number of devices renamed
	 */
	public async applyNames(namesBySerial: Map<string, string>): Promise<number> {
		let renamed = 0;
		for (const dev of this.devices.values()) {
			const serial = fieldValue(getField(dev.tree, 'device', '0', 'serial_number'));
			const name =
				(serial !== null ? namesBySerial.get(String(serial)) : undefined) ??
				namesBySerial.get(serialFromDeviceId(dev.id) ?? '');
			if (!name) {
				continue;
			}
			const id = `${DEVICES_FOLDER}.${dev.id}`;
			const obj = await this.adapter.getObjectAsync(id);
			const current = obj?.common?.name;
			if (current === name) {
				continue;
			}
			if (obj && typeof current === 'string' && current !== deviceName(dev)) {
				continue;
			}
			await this.adapter.extendObject(id, { common: { name } });
			renamed++;
		}
		return renamed;
	}

	/**
	 * Name of a device for log messages: the name of the ioBroker object (e.g. taken from the GARDENA app).
	 *
	 * @param dev device
	 * @returns display name
	 */
	private async label(dev: DeviceSnapshot): Promise<string> {
		const obj = await this.adapter.getObjectAsync(`${DEVICES_FOLDER}.${dev.id}`);
		const name = obj?.common?.name;
		if (typeof name === 'string' && name) {
			return name;
		}
		if (name && typeof name === 'object') {
			return name.de ?? name.en ?? deviceName(dev);
		}
		return deviceName(dev);
	}

	/** Sets all devices offline (e.g. connection to the gateway lost). */
	public async setAllOffline(): Promise<void> {
		for (const id of this.devices.keys()) {
			await this.adapter.setStateChangedAsync(`${DEVICES_FOLDER}.${id}.info.unreach`, true, true);
		}
	}

	private async updateDevice(dev: DeviceSnapshot, full: boolean): Promise<void> {
		const base = `${DEVICES_FOLDER}.${dev.id}`;
		await this.ensureObject(base, {
			type: 'device',
			common: {
				name: deviceName(dev),
				statusStates: { offlineId: `${this.adapter.namespace}.${base}.info.unreach` },
			},
			native: { kind: dev.kind, service: dev.service },
		});
		const { channels, states } = buildDevice(dev);
		for (const ch of channels) {
			await this.ensureObject(`${base}.${ch.id}`, { type: 'channel', common: { name: ch.name }, native: {} });
		}
		const all: StateSpec[] = this.rawStates ? [...states, ...buildRawStates(dev)] : states;
		if (this.rawStates) {
			await this.ensureObject(`${base}.raw`, {
				type: 'channel',
				common: { name: translatedName('Raw values (expert)') },
				native: {},
			});
		}
		for (const spec of all) {
			const id = `${base}.${spec.id}`;
			if (spec.id.startsWith('raw.')) {
				// raw.<object>.<instance>.<resource>: create the levels in between
				const [, object, instance] = spec.id.split('.');
				for (const [path, name] of [
					[object, object],
					[`${object}.${instance}`, `${object}/${instance}`],
				]) {
					await this.ensureObject(`${base}.raw.${path}`, { type: 'channel', common: { name }, native: {} });
				}
			}
			if (!this.knownObjects.has(id)) {
				await this.adapter.extendObject(id, {
					type: 'state',
					common: spec.common as ioBroker.StateCommon,
					native: {},
				});
				this.knownObjects.add(id);
				if (spec.value === undefined && spec.common.def !== undefined) {
					// adapter owned setting (e.g. duration): initialise once
					const existing = await this.adapter.getStateAsync(id);
					if (!existing || existing.val === null) {
						await this.adapter.setState(id, spec.common.def as ioBroker.StateValue, true);
					} else if (!existing.ack) {
						// written while the adapter was not running
						await this.storeDuration(id, existing.val);
					}
				}
			}
			if (spec.value !== undefined && (spec.value !== null || full)) {
				await this.adapter.setStateChangedAsync(id, {
					val: spec.value,
					ack: true,
					...(spec.ts ? { ts: spec.ts } : {}),
				});
			}
		}
		if (full) {
			await this.removeObsolete(base, new Set(all.map(spec => `${base}.${spec.id}`)));
		}
	}

	/**
	 * Deletes states of a device that the adapter no longer creates (e.g. after an update or when the raw
	 * values were switched off in the settings).
	 *
	 * @param base device object id (relative)
	 * @param wanted relative ids of all states that should exist
	 */
	private async removeObsolete(base: string, wanted: Set<string>): Promise<void> {
		const prefix = `${this.adapter.namespace}.${base}.`;
		const view = await this.adapter.getObjectViewAsync('system', 'state', {
			startkey: prefix,
			endkey: `${prefix}\u9999`,
		});
		let keptRaw = false;
		for (const row of view.rows) {
			const rel = row.id.slice(this.adapter.namespace.length + 1);
			if (wanted.has(rel) || (this.rawStates && rel.startsWith(`${base}.raw.`))) {
				continue;
			}
			const custom = row.value?.common?.custom;
			if (custom && Object.keys(custom).length) {
				// history/database settings would be lost for good – keep the state and tell the user
				this.adapter.log.warn(
					`State ${rel} is no longer used, but kept because it has custom settings (e.g. history). Delete it manually if not needed.`,
				);
				keptRaw ||= rel.startsWith(`${base}.raw.`);
				continue;
			}
			await this.adapter.delObjectAsync(rel);
			this.knownObjects.delete(rel);
			this.adapter.log.debug(`Removed obsolete state ${rel}`);
		}
		if (!this.rawStates && !keptRaw && (await this.adapter.getObjectAsync(`${base}.raw`))) {
			await this.adapter.delObjectAsync(`${base}.raw`, { recursive: true });
			this.knownObjects.delete(`${base}.raw`);
		}
	}

	private async ensureObject(id: string, obj: ioBroker.SettableObject): Promise<void> {
		if (this.knownObjects.has(id)) {
			return;
		}
		if (obj.type === 'device') {
			// keep a name the user has changed
			await this.adapter.setObjectNotExistsAsync(id, obj);
			await this.adapter.extendObject(id, {
				native: obj.native,
				common: { statusStates: (obj.common as any).statusStates },
			});
		} else {
			await this.adapter.extendObject(id, obj);
		}
		this.knownObjects.add(id);
	}

	/**
	 * Executes a command written by the user.
	 *
	 * @param id full state id
	 * @param state new state (ack = false)
	 */
	public async handleCommand(id: string, state: ioBroker.State): Promise<void> {
		const rel = id.slice(this.adapter.namespace.length + 1);
		const parts = rel.split('.');
		if (parts[0] !== DEVICES_FOLDER || parts.length < 3) {
			return;
		}
		const channel = parts[2];
		const name = parts[3] ?? '';

		// adapter owned settings are only stored, neither the device nor the gateway is needed for that
		if (name === 'duration') {
			await this.storeDuration(id, state.val);
			return;
		}
		const dev = this.devices.get(parts[1]);
		if (!dev) {
			this.adapter.log.warn(
				`Unknown device ${parts[1]}, command ${parts.slice(2).join('.')} was not sent. ` +
					'Either the adapter is still reading the devices or the device is no longer in the GARDENA app.',
			);
			await this.restoreState(id);
			return;
		}
		const gen1 = dev.service === 'lemonbeatd';
		// Commands to offline devices are not sent. The gateway might queue them and execute
		// them much later (e.g. a valve opening when the device is mounted again in spring).
		if (fieldValue(getField(dev.tree, 'connection_status', '0', 'online')) === false) {
			this.adapter.log.warn(`${await this.label(dev)} is offline, command ${channel}.${name} was not sent`);
			await this.restore(dev, id);
			return;
		}

		try {
			if (channel === 'info' && name === 'identify') {
				if (gen1) {
					await this.gen1Command(dev, GEN1_COMMAND.identify);
				} else {
					await this.client.execute(dev.service, dev.id, 'sg_common/0/identify');
				}
			} else if (channel === 'info' && name === 'resetErrors') {
				await this.gen1Command(dev, GEN1_COMMAND.resetValveErrors);
			} else if (channel === 'closeAll') {
				if (gen1) {
					await this.gen1Command(dev, GEN1_COMMAND.closeAllValves);
				} else {
					await this.client.execute(dev.service, dev.id, 'sg_common/0/stop_all_actuators', {
						as: encodeStringArray([GEN2_COMMAND_SOURCE]),
					});
				}
			} else if (/^valve\d+$/.test(channel)) {
				await this.valveCommand(dev, Number(channel.slice(5)), name, state, id);
				return;
			} else if (channel === 'sensor' && name === 'measure') {
				await this.gen1Command(dev, GEN1_COMMAND.measureSoilMoisture);
				await this.gen1Command(dev, GEN1_COMMAND.measureSoilTemperature);
				if (dev.kind === 'sensor1') {
					await this.gen1Command(dev, GEN1_COMMAND.measureLight);
					await this.gen1Command(dev, GEN1_COMMAND.measureAmbientTemperature);
				}
			} else if (channel === 'power') {
				await this.timerSwitch(dev, 'power_timer', name, state, id, 60);
				return;
			} else if (channel === 'pump') {
				if (name === 'operatingMode') {
					const mode = Number(state.val) ? 1 : 0;
					await this.client.write(dev.service, dev.id, 'lemonbeat/0/operating_mode', { vi: mode });
					await this.confirmUnchanged(dev, id, state, mode);
				} else if (name === 'turnOnPressure') {
					const bar = Math.round(Number(state.val) * 10) / 10;
					if (!Number.isFinite(bar) || bar <= 0) {
						this.adapter.log.warn(`Invalid switch-on pressure ${String(state.val)} bar`);
						await this.restore(dev, id);
						return;
					}
					await this.client.write(dev.service, dev.id, 'lemonbeat/0/turn_on_pressure', { vf: bar });
					await this.confirmUnchanged(dev, id, state, bar);
				} else if (name === 'drippingAlert') {
					const value = Number(state.val);
					if (![0, 1, 2].includes(value)) {
						this.adapter.log.warn(
							`Invalid dripping alert ${String(state.val)} (0 = 60 min, 1 = 2 min, 2 = off)`,
						);
						await this.restore(dev, id);
						return;
					}
					await this.client.write(dev.service, dev.id, 'lemonbeat/0/dripping_alert', { vi: value });
					await this.confirmUnchanged(dev, id, state, value);
				} else if (name === 'resetWaterCounter') {
					await this.gen1Command(dev, GEN1_COMMAND.resetWaterCounter);
				} else {
					await this.timerSwitch(dev, 'watering_timer_1', name, state, id, 30);
					return;
				}
			} else if (channel === 'mower') {
				await this.mowerCommand(dev, name, id);
			} else {
				return;
			}
			this.adapter.log.debug(`Command ${rel} sent`);
		} catch (err) {
			this.adapter.log.warn(
				/did not answer|unknown reason/.test((err as Error).message)
					? `${await this.label(dev)} did not react to ${channel}.${name}. Is it in radio range and are the batteries OK?`
					: `Command ${rel} failed: ${(err as Error).message}`,
			);
			await this.restore(dev, id);
		}
	}

	private async valveCommand(
		dev: DeviceSnapshot,
		valve: number,
		name: string,
		state: ioBroker.State,
		id: string,
	): Promise<void> {
		const base = id.slice(0, id.lastIndexOf('.'));
		const gen1 = dev.service === 'lemonbeatd';
		try {
			if (name === 'open') {
				const open = state.val === true || state.val === 'true' || state.val === 1;
				const seconds = open ? await this.durationSeconds(`${base}.duration`, 30) : 0;
				if (gen1) {
					await this.client.write(dev.service, dev.id, `lemonbeat/0/watering_timer_${valve}`, {
						vi: seconds,
					});
				} else if (open) {
					await this.client.execute(dev.service, dev.id, `actuator/${valve - 1}/start`, {
						as: encodeStringArray([GEN2_COMMAND_SOURCE, String(seconds)]),
					});
				} else {
					await this.client.execute(dev.service, dev.id, `actuator/${valve - 1}/stop`, {
						as: encodeStringArray([GEN2_COMMAND_SOURCE]),
					});
				}
				this.adapter.log.info(
					open
						? `Valve ${valve} of ${await this.label(dev)} opened for ${seconds / 60} min`
						: `Valve ${valve} of ${await this.label(dev)} closed`,
				);
				// the gateway confirms the new valve state with an event (ack = true)
				await this.confirmUnchanged(dev, id, state, open);
			} else if (name === 'buttonTime') {
				const minutes = toNumber(state.val);
				if (Number.isNaN(minutes)) {
					this.adapter.log.warn(
						`Invalid button time ${String(state.val)} for valve ${valve} of ${await this.label(dev)}, please write the minutes as a number`,
					);
					await this.restore(dev, id);
					return;
				}
				const seconds = Math.min(MAX_SECONDS, Math.max(0, Math.round(minutes * 60)));
				if (gen1) {
					await this.client.write(dev.service, dev.id, 'lemonbeat/0/button_config_time', { vi: seconds });
				} else {
					await this.client.write(dev.service, dev.id, `actuator/${valve - 1}/default_duration_seconds`, {
						vi: seconds,
					});
				}
				await this.confirmUnchanged(dev, id, state, Math.round(seconds / 60));
			}
		} catch (err) {
			this.adapter.log.warn(`Valve ${valve} of ${await this.label(dev)}: ${(err as Error).message}`);
			await this.restore(dev, id);
		}
	}

	/**
	 * Switches a Gen1 timer resource (Power Adapter, Pump): >0 = on for seconds, 0 = off.
	 *
	 * @param dev device
	 * @param resource timer resource in `lemonbeat/0`
	 * @param name state name (`on`)
	 * @param state new state
	 * @param id full state id
	 * @param defaultMinutes fallback duration
	 */
	private async timerSwitch(
		dev: DeviceSnapshot,
		resource: string,
		name: string,
		state: ioBroker.State,
		id: string,
		defaultMinutes: number,
	): Promise<void> {
		if (name !== 'on') {
			return;
		}
		try {
			const on = state.val === true || state.val === 'true' || state.val === 1;
			const seconds = on ? await this.durationSeconds(id.replace(/\.on$/, '.duration'), defaultMinutes) : 0;
			await this.client.write(dev.service, dev.id, `lemonbeat/0/${resource}`, { vi: seconds });
			this.adapter.log.info(
				on
					? `${await this.label(dev)} switched on for ${seconds / 60} min`
					: `${await this.label(dev)} switched off`,
			);
			await this.confirmUnchanged(dev, id, state, on);
		} catch (err) {
			this.adapter.log.warn(`${await this.label(dev)}: ${(err as Error).message}`);
			await this.restore(dev, id);
		}
	}

	/**
	 * Mower commands for Gen1 (Lemonbeat) and Gen2 (LwM2M) mowers.
	 *
	 * @param dev device
	 * @param name command (start, parkUntilNextTask, parkUntilFurtherNotice, pause)
	 * @param id full state id
	 */
	private async mowerCommand(dev: DeviceSnapshot, name: string, id: string): Promise<void> {
		const gen1 = dev.service === 'lemonbeatd';
		const seconds = name === 'start' ? await this.durationSeconds(id.replace(/\.start$/, '.duration'), 60) : 0;
		if (name === 'start' || name === 'parkUntilNextTask') {
			if (!gen1) {
				await this.client.execute(dev.service, dev.id, 'smart_system_mower_api/0/manual_start', {
					as: encodeStringArray([String(seconds)]),
				});
			} else if (getField(dev.tree, 'lemonbeat', '0', 'mower_timer')) {
				await this.client.write(dev.service, dev.id, 'lemonbeat/0/mower_timer', { vi: seconds });
			} else {
				// LONA mowers: 2 bytes distance from the charging station (0 = default) + 4 bytes seconds, big endian
				const data = Buffer.alloc(6);
				data.writeUInt32BE(seconds, 2);
				await this.client.write(dev.service, dev.id, 'lemonbeat/0/mower_timer_with_distance', {
					vo: data.toString('base64'),
				});
			}
		} else if (name === 'parkUntilFurtherNotice') {
			if (gen1) {
				// pause the schedule until a date far in the future (2042-12-31 22:00): year little endian, month, day, hour, minute
				const data = Buffer.from([2042 & 0xff, 2042 >> 8, 12, 31, 22, 0]);
				await this.client.write(dev.service, dev.id, 'lemonbeat/0/action_paused_until_1', {
					vo: data.toString('base64'),
				});
			} else {
				await this.client.execute(dev.service, dev.id, 'smart_system_mower_api/0/park_until_further_notice');
			}
		} else if (name === 'pause' && !gen1) {
			await this.client.execute(dev.service, dev.id, 'mower_app/0/pause');
		} else {
			return;
		}
		this.adapter.log.info(`${await this.label(dev)}: ${name}${name === 'start' ? ` for ${seconds / 60} min` : ''}`);
	}

	private async durationSeconds(durationId: string, defaultMinutes: number): Promise<number> {
		const st = await this.adapter.getStateAsync(durationId);
		return Math.max(1, Math.round(usableMinutes(st?.val ?? null, defaultMinutes) * 60));
	}

	/**
	 * Confirms a `duration` with the minutes the adapter really uses.
	 *
	 * @param id state id
	 * @param val value written by the user
	 */
	private async storeDuration(id: string, val: ioBroker.StateValue): Promise<void> {
		const defaultMinutes = /\.(valve\d+|pump)\.duration$/.test(id) ? 30 : 60;
		const minutes = usableMinutes(val, defaultMinutes);
		// a numeric text is fine and only converted
		if (minutes !== Number(val)) {
			const name = id.split('.').slice(-2).join('.');
			if (Number(val) > minutes) {
				this.adapter.log.info(`${name}: ${String(val)} min is too long, the maximum of ${minutes} min is used`);
			} else {
				this.adapter.log.warn(
					`${name}: ${String(val)} is no valid time, ${minutes} min are used. Please write the minutes as a number greater than 0`,
				);
			}
		}
		await this.adapter.setState(id, minutes, true);
	}

	private async gen1Command(dev: DeviceSnapshot, command: number): Promise<void> {
		await this.client.write('lemonbeatd', dev.id, 'lemonbeat/0/command', { vi: command });
	}

	/**
	 * Definition and latest known value of a state.
	 *
	 * @param dev device
	 * @param id full state id
	 */
	private currentSpec(dev: DeviceSnapshot, id: string): StateSpec | undefined {
		const rel = id.slice(`${this.adapter.namespace}.${DEVICES_FOLDER}.${dev.id}.`.length);
		// a new discovery replaces the snapshot, also while a command is still waiting for its answer
		return buildDevice(this.devices.get(dev.id) ?? dev).states.find(s => s.id === rel);
	}

	/**
	 * Writes the actual device value back after a failed command.
	 *
	 * @param dev device
	 * @param id full state id
	 */
	private async restore(dev: DeviceSnapshot, id: string): Promise<void> {
		const spec = this.currentSpec(dev, id);
		if (spec && spec.value !== undefined) {
			await this.adapter.setState(id, { val: spec.value, ack: true });
		}
	}

	/**
	 * Writes the last known value back when a command could not be sent at all.
	 *
	 * @param id full state id
	 */
	public async restoreState(id: string): Promise<void> {
		const dev = this.devices.get(id.slice(this.adapter.namespace.length + 1).split('.')[1]);
		if (dev) {
			await this.restore(dev, id);
		} else if (this.synced && (await this.adapter.getObjectAsync(id))?.common.read) {
			// The gateway does not know the device (any more), so its value is unknown.
			// Before the first discovery nothing is written: it sets the actual value right afterwards.
			await this.adapter.setState(id, null, true);
		}
	}

	/**
	 * Confirms a successful command that did not change anything (e.g. closing a closed valve): the gateway may
	 * not send an event then. If the device value differs, the event with the new value is still to come.
	 *
	 * @param dev device
	 * @param id full state id
	 * @param state command written by the user
	 * @param sent value the state has after the command
	 */
	private async confirmUnchanged(
		dev: DeviceSnapshot,
		id: string,
		state: ioBroker.State,
		sent: boolean | number,
	): Promise<void> {
		const current = await this.adapter.getStateAsync(id);
		// already confirmed by an event, or replaced by a newer command that gets its own answer
		if (!current || current.ack || current.val !== state.val) {
			return;
		}
		// Read the device value only now, right before writing it: an event that arrives later is written later.
		const value = this.currentSpec(dev, id)?.value;
		// the pump reports its pressure as 32 bit float (2.7 as 2.700000048), all other numbers are integers
		if ((typeof value === 'number' ? Math.round(value * 10) / 10 : value) === sent) {
			await this.adapter.setState(id, { val: sent, ack: true });
		}
	}
}
