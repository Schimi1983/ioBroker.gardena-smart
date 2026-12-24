/*
 * ioBroker adapter for the GARDENA smart system
 * Created with @iobroker/create-adapter v3.1.5
 */

import * as utils from '@iobroker/adapter-core';
import { CloudAuthError, CloudClient, CloudQuotaError } from './lib/cloud/cloud-client';
import { QuotaCounter, WEEKLY_LIMIT } from './lib/cloud/quota';
import { DeviceManager } from './lib/devices/device-manager';
import { DEVICE_COMMANDS } from './lib/devices/states';
import { type GatewayCertificate, GatewayClient, type Timers } from './lib/local/gateway-client';
import { type TestResult, testConnection } from './lib/local/connection-test';
import type { GatewayEvent } from './lib/local/protocol';

/** States the user can write (subscribed, all others are only written by the adapter). */
const COMMAND_PATTERNS = [
	...DEVICE_COMMANDS.map(name => `devices.*.${name}`),
	'info.trustNewCertificate',
	'cloud.refresh',
	'cloud.quota.reset',
];

/** Device names are read from the cloud once a day (2 requests per garden). */
const CLOUD_REFRESH_MS = 24 * 60 * 60 * 1000;
/** First waiting time after a "too many requests" answer without Retry-After, doubled on every repetition */
const CLOUD_BLOCK_DEFAULT_MS = 60 * 60 * 1000;
/** Longest waiting time after repeated "too many requests" answers */
const CLOUD_BLOCK_MAX_MS = 24 * 60 * 60 * 1000;

class GardenaSmart extends utils.Adapter {
	private client: GatewayClient | undefined;
	private devices: DeviceManager | undefined;
	private rediscoverTimer: ioBroker.Timeout | undefined;
	private discovering = false;
	private cloud: CloudClient | undefined;
	private quota = new QuotaCounter();
	private cloudNames: Map<string, string> | undefined;
	private cloudTimer: ioBroker.Interval | undefined;
	private quotaTimer: ioBroker.Interval | undefined;
	private cloudBlockedUntil = 0;
	/** consecutive "too many requests" answers (for the increasing waiting time) */
	private cloudRejections = 0;
	private cloudStarted = false;
	/** number of local devices when the names were last read */
	private cloudDeviceCount = 0;

	public constructor(options: Partial<utils.AdapterOptions> = {}) {
		super({
			...options,
			name: 'gardena-smart',
		});
		this.on('ready', this.onReady.bind(this));
		this.on('stateChange', (id, state) => this.runAsync(this.onStateChange(id, state), 'Processing a command'));
		this.on('message', obj => this.runAsync(this.onMessage(obj), 'Answering a message'));
		this.on('unload', this.onUnload.bind(this));
	}

	private async onReady(): Promise<void> {
		await this.setState('info.connection', false, true);

		const host = (this.config.host ?? '').trim();
		const port = Number(this.config.port) || 8443;
		if (!host || !this.config.password) {
			this.log.error(
				'Please enter the address and the password of your GARDENA smart Gateway in the adapter settings.',
			);
			return;
		}

		for (const pattern of COMMAND_PATTERNS) {
			this.subscribeStates(pattern);
		}
		await this.initCloud();
		this.startClient(host, port);
	}

	/**
	 * Creates the gateway connection. A stored certificate is pinned, otherwise it is trusted on first use.
	 *
	 * @param host address of the gateway
	 * @param port port of the local API
	 */
	private startClient(host: string, port: number): void {
		this.runAsync(
			(async () => {
				const stored = await this.getStateAsync('info.certificate');
				const certificatePem =
					typeof stored?.val === 'string' && stored.val.includes('BEGIN CERTIFICATE')
						? stored.val
						: undefined;

				const timers: Timers = {
					startTimeout: (cb, ms) => this.setTimeout(cb, ms),
					stopTimeout: h => this.clearTimeout(h as ioBroker.Timeout),
					startInterval: (cb, ms) => this.setInterval(cb, ms),
					stopInterval: h => this.clearInterval(h as ioBroker.Interval),
				};
				const client = new GatewayClient({
					host,
					port,
					password: this.config.password,
					certificatePem,
					log: this.log,
					timers,
				});
				// after pressing "info.trustNewCertificate" twice quickly the first client may already be running
				this.client?.stop();
				this.client = client;
				this.devices = new DeviceManager(this, client, !!this.config.rawStates);

				client.on('certificate', (cert: GatewayCertificate) =>
					this.runAsync(this.storeCertificate(cert), 'Storing the gateway certificate'),
				);
				client.on('connected', () => this.runAsync(this.onConnected(), 'Reading the devices'));
				client.on('disconnected', () => this.setConnection(false));
				client.on('authFailed', () => this.setConnection(false));
				client.on('certificateMismatch', () => this.setConnection(false));
				client.on('event', (event: GatewayEvent) =>
					this.runAsync(this.onGatewayEvent(event), 'Processing a gateway message'),
				);
				if (certificatePem) {
					const fp = await this.getStateAsync('info.certificateFingerprint');
					this.log.debug(`Using pinned gateway certificate ${String(fp?.val ?? '')}`);
				}
				client.start();
			})(),
			'Starting the connection',
		);
	}

	private async storeCertificate(cert: GatewayCertificate): Promise<void> {
		await this.setState('info.certificate', cert.pem, true);
		await this.setState('info.certificateFingerprint', cert.fingerprint, true);
		if (cert.hostname) {
			await this.setState('info.gateway', cert.hostname, true);
		}
	}

	private async onConnected(): Promise<void> {
		await this.setState('info.connection', true, true);
		await this.discover();
	}

	/** Reads all devices from the gateway and updates the objects. */
	private async discover(): Promise<void> {
		if (!this.client || !this.devices || this.discovering) {
			return;
		}
		this.discovering = true;
		try {
			const found = await this.client.discover();
			await this.devices.sync(found);
			await this.setState('info.devices', this.devices.count, true);
			this.log.info(`${found.size} GARDENA device(s) found`);
			if (this.cloudNames) {
				await this.devices.applyNames(this.cloudNames);
			} else if (this.cloud && !this.cloudStarted) {
				this.cloudStarted = true;
				// The names are stored in the device objects. After a restart they are only read
				// again if the last successful read is older than a day or the number of devices changed –
				// restarts (updates, settings) would otherwise cost 2 requests each.
				const last = await this.getStateAsync('cloud.lastUpdate');
				const known = await this.getStateAsync('cloud.devices');
				const fresh = typeof last?.val === 'number' && Date.now() - last.val < CLOUD_REFRESH_MS;
				if (fresh && known?.val === this.devices.count) {
					this.cloudDeviceCount = this.devices.count;
					this.log.debug('Device names from the cloud are up to date, no cloud request needed');
				} else {
					this.runAsync(this.refreshCloud(), 'Reading the names from the cloud');
				}
			} else if (this.cloud && this.devices.count > this.cloudDeviceCount) {
				// a new device appeared: read its name
				this.runAsync(this.refreshCloud(), 'Reading the names from the cloud');
			}
		} catch (err) {
			this.log.warn(`Reading the devices failed: ${(err as Error).message}`);
		} finally {
			this.discovering = false;
		}
	}

	private async onGatewayEvent(event: GatewayEvent): Promise<void> {
		if (!this.devices) {
			return;
		}
		try {
			const known = await this.devices.applyEvent(event);
			if (!known && !this.rediscoverTimer) {
				// a new device was added to the gateway: read the device list again (debounced)
				this.rediscoverTimer = this.setTimeout(() => {
					this.rediscoverTimer = undefined;
					this.runAsync(this.discover(), 'Reading the devices');
				}, 5_000);
			}
		} catch (err) {
			this.log.warn(`Processing a gateway message failed: ${(err as Error).message}`);
		}
	}

	private async onStateChange(id: string, state: ioBroker.State | null | undefined): Promise<void> {
		if (!state || state.ack) {
			return;
		}
		if (id === `${this.namespace}.info.trustNewCertificate`) {
			this.log.info('Trusting the next certificate the gateway presents');
			this.client?.stop();
			await this.setState('info.certificate', '', true);
			await this.setState('info.certificateFingerprint', '', true);
			this.startClient((this.config.host ?? '').trim(), Number(this.config.port) || 8443);
			return;
		}
		if (id === `${this.namespace}.cloud.refresh`) {
			await this.refreshCloud(true);
			return;
		}
		if (id === `${this.namespace}.cloud.quota.reset`) {
			this.log.info('Request counter of the GARDENA cloud reset');
			this.quota.reset();
			this.cloudBlockedUntil = 0;
			// otherwise the pause would be back after a restart
			await this.setState('cloud.blockedUntil', null, true);
			await this.saveQuota();
			return;
		}
		// a duration is only stored in ioBroker, that works without the gateway
		if (!this.client?.connected && !id.endsWith('.duration')) {
			this.log.warn('Command not possible: no connection to the GARDENA smart Gateway');
			await this.devices?.restoreState(id);
			return;
		}
		await this.devices?.handleCommand(id, state);
	}

	/**
	 * Messages from the settings page ("Test connection" button).
	 *
	 * @param obj message
	 */
	private async onMessage(obj: ioBroker.Message): Promise<void> {
		if (!obj.callback) {
			return;
		}
		let answer: { result: string } | { error: string };
		if (obj.command === 'testConnection') {
			try {
				answer = await this.testSettings(obj);
			} catch (err) {
				answer = { error: (err as Error).message };
			}
		} else {
			answer = { error: 'unknown command' };
		}
		this.sendTo(obj.from, obj.command, answer, obj.callback);
	}

	/**
	 * Tests the connection with the values entered on the settings page.
	 *
	 * @param obj message with host, port and password
	 * @returns text for the user
	 */
	private async testSettings(obj: ioBroker.Message): Promise<{ result: string } | { error: string }> {
		const data = (obj.message ?? {}) as { host?: unknown; port?: unknown; password?: unknown };
		const host = typeof data.host === 'string' ? data.host.trim() : '';
		const port = Number(data.port) || 8443;
		// the certificate this instance already trusts is used if the address did not change
		let certificatePem: string | undefined;
		if (host === (this.config.host ?? '').trim() && port === (Number(this.config.port) || 8443)) {
			const stored = await this.getStateAsync('info.certificate');
			if (typeof stored?.val === 'string' && stored.val.includes('BEGIN CERTIFICATE')) {
				certificatePem = stored.val;
			}
		}
		const result = await testConnection({
			host,
			port,
			password: typeof data.password === 'string' ? data.password : '',
			certificatePem,
			log: this.log,
			timers: {
				startTimeout: (cb, ms) => this.setTimeout(cb, ms),
				stopTimeout: h => this.clearTimeout(h as ioBroker.Timeout),
				startInterval: (cb, ms) => this.setInterval(cb, ms),
				stopInterval: h => this.clearInterval(h as ioBroker.Interval),
			},
		});
		// this.language is only set when the adapter asks for it in io-package.json, so read the system language
		const system = await this.getForeignObjectAsync('system.config');
		const text = testResultText(result, system?.common?.language === 'de');
		return result.outcome === 'ok' ? { result: text } : { error: text };
	}

	/** Prepares the optional cloud connection (only if App Key and App Secret are entered). */
	private async initCloud(): Promise<void> {
		const appKey = (this.config.appKey ?? '').trim();
		const appSecret = (this.config.appSecret ?? '').trim();
		await this.setState('cloud.connection', false, true);
		const limit = Math.round(Number(this.config.cloudLimit));
		this.quota = new QuotaCounter(Date.now, limit > 0 ? limit : WEEKLY_LIMIT);
		const stored = await this.getStateAsync('cloud.quota.log');
		this.quota.load(stored?.val);
		// a pause from before the restart still applies
		const blocked = await this.getStateAsync('cloud.blockedUntil');
		if (typeof blocked?.val === 'number' && blocked.val > Date.now()) {
			this.cloudBlockedUntil = blocked.val;
		}
		await this.updateQuotaStates();
		// the rolling window moves on even without requests
		this.quotaTimer = this.setInterval(
			() => this.runAsync(this.updateQuotaStates(), 'Updating the request counter'),
			60 * 60 * 1000,
		);
		if (!appKey || !appSecret) {
			this.log.debug('No App Key entered: the GARDENA cloud is not used');
			return;
		}
		this.cloud = new CloudClient({
			appKey,
			appSecret,
			quota: this.quota,
			onRequest: () => this.runAsync(this.saveQuota(), 'Saving the request counter'),
		});
		// Checked hourly against the last successful read instead of a fixed 24 h interval from the
		// adapter start – otherwise every restart postponed the next read by up to a day (seen in the long-run test).
		this.cloudTimer = this.setInterval(
			() => this.runAsync(this.refreshCloudIfDue(), 'Reading the names from the cloud'),
			60 * 60 * 1000,
		);
	}

	/**
	 * Reads the device names from the GARDENA app (cloud) and takes them over.
	 *
	 * @param manual triggered by the user (may use the reserve kept for commands)
	 */
	private async refreshCloud(manual = false): Promise<void> {
		if (!this.cloud) {
			this.log.warn('Please enter App Key and App Secret in the settings to use the GARDENA cloud');
			return;
		}
		if (Date.now() < this.cloudBlockedUntil) {
			this.log.info(
				`GARDENA cloud paused until ${new Date(this.cloudBlockedUntil).toLocaleString()} (too many requests)`,
			);
			return;
		}
		try {
			const list = await this.cloud.listDevices(manual ? 'command' : 'background');
			this.cloudRejections = 0;
			const names = new Map<string, string>();
			for (const dev of list) {
				if (dev.serial && dev.name) {
					names.set(dev.serial, dev.name);
				}
			}
			this.cloudNames = names;
			const renamed = this.devices ? await this.devices.applyNames(names) : 0;
			await this.setState('cloud.connection', true, true);
			await this.setState('cloud.lastUpdate', Date.now(), true);
			this.cloudDeviceCount = this.devices?.count ?? 0;
			await this.setState('cloud.devices', this.cloudDeviceCount, true);
			await this.setState('cloud.blocked', false, true);
			this.log.info(`GARDENA cloud: ${list.length} device(s) in the app, ${renamed} name(s) taken over`);
		} catch (err) {
			await this.setState('cloud.connection', false, true);
			if (err instanceof CloudAuthError) {
				this.log.error(`GARDENA cloud: ${err.message}`);
			} else if (err instanceof CloudQuotaError) {
				const summary = this.quota.summary();
				let waitMs: number;
				if (err.retryAfterMs !== null) {
					// the cloud says how long to wait
					waitMs = err.retryAfterMs;
				} else if (summary.used > 0 && !this.quota.allowsPriority('background') && summary.nextRelease) {
					// own counter: wait until the oldest request leaves the 7 day window
					waitMs = summary.nextRelease - Date.now();
				} else {
					// rejected by the cloud without hint: 1 h, 2 h, 4 h … max. 24 h
					this.cloudRejections++;
					waitMs = Math.min(CLOUD_BLOCK_DEFAULT_MS * 2 ** (this.cloudRejections - 1), CLOUD_BLOCK_MAX_MS);
				}
				this.cloudBlockedUntil = Date.now() + Math.max(waitMs, 60_000);
				await this.setState('cloud.blocked', true, true);
				await this.setState('cloud.blockedUntil', this.cloudBlockedUntil, true);
				this.log.warn(
					`GARDENA cloud: ${err.message}. Next try after ${new Date(this.cloudBlockedUntil).toLocaleString()}`,
				);
			} else {
				this.log.warn(`GARDENA cloud: ${(err as Error).message}`);
			}
		}
	}

	/** Reads the names again when the last successful read is older than a day. */
	private async refreshCloudIfDue(): Promise<void> {
		if (!this.cloudStarted) {
			return;
		}
		const last = await this.getStateAsync('cloud.lastUpdate');
		if (typeof last?.val !== 'number' || Date.now() - last.val >= CLOUD_REFRESH_MS) {
			await this.refreshCloud();
		}
	}

	private async saveQuota(): Promise<void> {
		await this.setState('cloud.quota.log', this.quota.serialize(), true);
		await this.updateQuotaStates();
	}

	private async updateQuotaStates(): Promise<void> {
		const q = this.quota.summary();
		await this.setStateChangedAsync('cloud.quota.used', q.used, true);
		await this.setStateChangedAsync('cloud.quota.limit', q.limit, true);
		await this.setStateChangedAsync('cloud.quota.remaining', q.remaining, true);
		await this.setStateChangedAsync('cloud.quota.percent', q.percent, true);
		await this.setStateChangedAsync('cloud.quota.warning', q.warning, true);
		const blocked = Date.now() < this.cloudBlockedUntil;
		if (!blocked) {
			this.cloudBlockedUntil = 0;
		}
		// also after a restart: the pause may have ended while the adapter was not running
		await this.setStateChangedAsync('cloud.blocked', blocked, true);
	}

	/**
	 * Runs a promise from an event handler or timer and logs a failure instead of leaving it unhandled.
	 *
	 * @param promise the running task
	 * @param what description for the log
	 */
	private runAsync(promise: Promise<unknown>, what: string): void {
		promise.catch((err: unknown) => this.log.warn(`${what} failed: ${(err as Error)?.message ?? String(err)}`));
	}

	/**
	 * Sets info.connection; a failure (e.g. while the adapter is stopping) is only logged as debug.
	 *
	 * @param connected new value
	 */
	private setConnection(connected: boolean): void {
		this.setState('info.connection', connected, true).catch((err: unknown) =>
			this.log.debug(`Setting info.connection failed: ${(err as Error)?.message ?? String(err)}`),
		);
	}

	private onUnload(callback: () => void): void {
		try {
			this.client?.stop();
			if (this.cloudTimer) {
				this.clearInterval(this.cloudTimer);
			}
			if (this.quotaTimer) {
				this.clearInterval(this.quotaTimer);
			}
			this.setConnection(false);
			callback();
		} catch {
			callback();
		}
	}
}

/**
 * Text for the result of the connection test, written for users without technical knowledge.
 *
 * @param r result
 * @param de German instead of English
 */
function testResultText(r: TestResult, de: boolean): string {
	switch (r.outcome) {
		case 'ok':
			return de
				? `Verbindung klappt – ${r.devices ?? 0} Gerät(e) gefunden. Jetzt speichern.`
				: `Connection works – ${r.devices ?? 0} device(s) found. Save the settings now.`;
		case 'noAddress':
			return de
				? 'Bitte Adresse und Passwort des Gateways eingeben.'
				: 'Please enter the address and the password of the gateway.';
		case 'wrongPassword':
			return de
				? 'Das Gateway lehnt das Passwort ab. Bitte das Passwort der lokalen API prüfen.'
				: 'The gateway rejects the password. Please check the password of the local API.';
		case 'otherGateway':
			return de
				? 'Unter dieser Adresse antwortet ein anderes Gateway als das gespeicherte (zurückgesetzt oder getauscht?). Nach dem Speichern einmal „info.trustNewCertificate“ drücken.'
				: 'Another gateway than the stored one answers at this address (reset or replaced?). After saving, press "info.trustNewCertificate" once.';
		case 'localApiOff':
			return de
				? 'Das Gateway antwortet, aber die lokale API ist aus. Bitte in der Weboberfläche des Gateways unter „Erweiterte Einstellungen“ einschalten.'
				: 'The gateway answers, but the local API is off. Please switch it on in the web interface of the gateway under "Advanced settings".';
		default:
			return de
				? `Gateway nicht erreichbar (${r.detail ?? ''}). Bitte Adresse prüfen und ob ioBroker das Gateway im Netzwerk erreichen kann.`
				: `Gateway not reachable (${r.detail ?? ''}). Please check the address and whether ioBroker can reach the gateway in your network.`;
	}
}

if (require.main !== module) {
	// Export the constructor in compact mode
	module.exports = (options: Partial<utils.AdapterOptions> | undefined) => new GardenaSmart(options);
} else {
	// otherwise start the instance directly
	(() => new GardenaSmart())();
}
