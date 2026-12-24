import assert from 'node:assert/strict';
import { decodePause, decodeSchedules, encodePause, parseUtcOffset, weekdayNames } from './schedule';

describe('schedule helpers (values recorded on a Water Control)', () => {
	it('parses the device time zone', () => {
		assert.equal(parseUtcOffset('UTC+01:00'), 60);
		assert.equal(parseUtcOffset('UTC-05:30'), -330);
		assert.equal(parseUtcOffset(undefined), 0);
	});

	it('decodes a pause until a date in local device time', () => {
		// 24.11.2026 19:41 at UTC+01:00
		const p = decodePause('6gcLGBMp', 60);
		assert.deepEqual(p, { paused: true, until: Date.UTC(2026, 10, 24, 18, 41), permanent: false });
	});

	it('detects "permanently" and "not paused"', () => {
		assert.equal(decodePause('9gcBEgEA', 60)?.permanent, true);
		assert.deepEqual(decodePause('', 60), { paused: false, until: 0, permanent: false });
		// 1970-01-01 00:00 = not paused (Irrigation Control)
		assert.deepEqual(decodePause(Buffer.from([0xb2, 0x07, 1, 1, 0, 0]).toString('base64'), 60), {
			paused: false,
			until: 0,
			permanent: false,
		});
	});

	it('encodes pauses like the GARDENA app', () => {
		assert.equal(encodePause(Date.UTC(2026, 10, 24, 18, 41), 60), '6gcLGBMp');
		assert.equal(encodePause('permanent', 60), '9gcBEgEA');
		assert.equal(encodePause(0, 60), '');
	});

	it('decodes the schedules', () => {
		assert.deepEqual(decodeSchedules('gH8HIwUAAIF/CAQjAAA='), [
			{ id: 0x80, days: 0x7f, start: '07:35', end: '07:40', minutes: 5 },
			{ id: 0x81, days: 0x7f, start: '08:04', end: '08:39', minutes: 35 },
		]);
		assert.deepEqual(decodeSchedules(''), []);
	});

	it('names the weekdays (app: without Sunday = 0x7E, without Saturday = 0x3F)', () => {
		assert.deepEqual(weekdayNames(0x7e), ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
		assert.deepEqual(weekdayNames(0x3f), ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sun']);
	});
});
