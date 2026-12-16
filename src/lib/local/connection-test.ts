/**
 * "Test connection" button of the settings page: one connection attempt with the values entered in the form.
 */
import { GatewayClient, type Logger, type Timers } from './gateway-client';

/** Possible results of the connection test */
export type TestOutcome = 'ok' | 'noAddress' | 'wrongPassword' | 'otherGateway' | 'localApiOff' | 'unreachable';

/** Result of the connection test */
export interface TestResult {
	/** what happened */
	outcome: TestOutcome;
	/** number of devices found (only for `ok`) */
	devices?: number;
	/** technical reason, e.g. `connect ECONNREFUSED 192.168.1.2:8443` (only for `unreachable`) */
	detail?: string;
}

/** Values for the connection test */
export interface TestOptions {
	/** address of the gateway */
	host: string;
	/** port of the local API */
	port: number;
	/** password of the local API */
	password: string;
	/** certificate the instance already trusts for this address */
	certificatePem?: string;
	/** timer functions of the adapter */
	timers: Timers;
	/** debug logger */
	log: Pick<Logger, 'debug'>;
	/** time limit for the whole test in ms (default 20 s) */
	timeoutMs?: number;
}

/**
 * Connects once to the gateway, reads the device list and closes the connection again.
 * Nothing is stored: a certificate trusted for the test is forgotten afterwards.
 *
 * @param options connection values from the settings page
 * @returns outcome of the test
 */
export async function testConnection(options: TestOptions): Promise<TestResult> {
	const host = options.host.trim();
	if (!host || !options.password) {
		return { outcome: 'noAddress' };
	}
	// the client reports a failed attempt once as warning and then retries: the first warning ends the test
	let onWarning: (msg: string) => void = () => undefined;
	const log: Logger = {
		debug: msg => options.log.debug(`Connection test: ${msg}`),
		info: msg => options.log.debug(`Connection test: ${msg}`),
		warn: msg => {
			options.log.debug(`Connection test: ${msg}`);
			onWarning(msg);
		},
		error: msg => options.log.debug(`Connection test: ${msg}`),
	};
	const client = new GatewayClient({
		host,
		port: options.port,
		password: options.password,
		certificatePem: options.certificatePem,
		log,
		timers: options.timers,
	});

	return new Promise<TestResult>(resolve => {
		let done = false;
		const pending: { timer?: unknown } = {};
		const finish = (result: TestResult): void => {
			if (done) {
				return;
			}
			done = true;
			options.timers.stopTimeout(pending.timer);
			client.removeAllListeners();
			client.stop();
			resolve(result);
		};
		pending.timer = options.timers.startTimeout(
			() => finish({ outcome: 'unreachable', detail: 'no answer' }),
			options.timeoutMs ?? 20_000,
		);
		onWarning = msg => {
			if (/local API/i.test(msg)) {
				finish({ outcome: 'localApiOff' });
			} else {
				finish({ outcome: 'unreachable', detail: msg.replace(/^.*failed: /, '') });
			}
		};

		client.on('authFailed', () => finish({ outcome: 'wrongPassword' }));
		client.on('certificateMismatch', () => finish({ outcome: 'otherGateway' }));
		client.on('connected', () => {
			void client
				.discover()
				.then(found => finish({ outcome: 'ok', devices: found.size }))
				.catch(() => finish({ outcome: 'ok', devices: 0 }));
		});
		client.start();
	});
}
