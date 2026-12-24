import assert from 'node:assert/strict';
import {
	decodeIntArray,
	decodeOpaqueText,
	decodeStringArray,
	deleteAtPath,
	encodeStringArray,
	fieldValue,
	instanceIds,
	mergeAtPath,
	parseFrame,
} from './protocol';

describe('protocol', () => {
	it('parses frames and skips broken messages', () => {
		assert.deepEqual(parseFrame('not json'), []);
		assert.deepEqual(parseFrame('{"a":1}'), []);
		const msgs = parseFrame('[null, 5, {"entity":{"path":"x"},"op":"update"}, {"request_id":"1","success":true}]');
		assert.equal(msgs.length, 2);
	});

	it('extracts values of all field types', () => {
		assert.equal(fieldValue({ vb: false }), false);
		assert.equal(fieldValue({ vi: 0, ts: 1 }), 0);
		assert.equal(fieldValue({ vf: 1.5 }), 1.5);
		assert.equal(fieldValue({ vs: '' }), '');
		assert.equal(fieldValue({ ai: ['0=1,1=-2'] }), '1,-2');
		assert.equal(fieldValue({ ai: [0] }), '0');
		assert.equal(fieldValue(undefined), null);
	});

	it('encodes and decodes arrays', () => {
		assert.deepEqual(decodeIntArray(['0=3,1=4']), [3, 4]);
		assert.deepEqual(decodeStringArray(["0='18',1='1800'"]), ['18', '1800']);
		assert.deepEqual(encodeStringArray(['18', '1800']), ["0='18',1='1800'"]);
		assert.deepEqual(encodeStringArray(['18']), ["0='18'"]);
	});

	it('decodes opaque text (valve names)', () => {
		const b64 = Buffer.concat([Buffer.from('Rasen vorne', 'utf8'), Buffer.alloc(5)]).toString('base64');
		assert.equal(decodeOpaqueText(b64), 'Rasen vorne');
	});

	it('merges partial updates and deletes', () => {
		const tree: Record<string, any> = {
			lemonbeat: { 0: { battery_level: { vi: 80, ts: 1 }, error: { vi: 0 } } },
		};
		mergeAtPath(tree, 'lemonbeat/0', { battery_level: { vi: 65, ts: 2 }, _urn: 'x' });
		assert.deepEqual(tree.lemonbeat['0'].battery_level, { vi: 65, ts: 2 });
		assert.deepEqual(tree.lemonbeat['0'].error, { vi: 0 });
		mergeAtPath(tree, 'actuator/1', { state: { vi: 2 } });
		assert.deepEqual(instanceIds(tree, 'actuator'), ['1']);
		mergeAtPath(tree, 'lemonbeat/0', { error: { vi: 1 } }, true);
		assert.equal(tree.lemonbeat['0'].battery_level, undefined);
		deleteAtPath(tree, 'actuator/1');
		assert.deepEqual(instanceIds(tree, 'actuator'), []);
	});
});
