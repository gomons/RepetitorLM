const test = require('node:test');
const assert = require('node:assert/strict');
const { Readable } = require('node:stream');
const { translationEvents } = require('../desktop/inference.cjs');

test('desktop inference streams UTF-8 and the completion reason as NDJSON', async () => {
  const bytes = Buffer.from('data: {"choices":[{"delta":{"content":"mañana"}}]}\r\n\r\n' +
    'data: {"choices":[{"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n');
  const split = bytes.indexOf(Buffer.from('ñ')) + 1;
  const input = Readable.toWeb(Readable.from([bytes.subarray(0, split), bytes.subarray(split)]));
  const response = new Response(Readable.toWeb(Readable.from(translationEvents(input))));
  const records = (await response.text()).trim().split('\n').map(JSON.parse);
  assert.deepEqual(records, [{ message: { content: 'mañana' } }, { done: true, done_reason: 'stop' }]);
});
