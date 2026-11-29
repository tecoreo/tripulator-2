import test from 'node:test';
import assert from 'node:assert/strict';
import { FRAME_RATE, runRecordLoop } from '../src/record.js';

test('record loop renders, steps, then advances 1/60 and does not use requestAnimationFrame', async () => {
  const order = [];
  let frames = 0;
  await runRecordLoop({
    isRecording: () => frames < 3,
    render() { order.push('render'); },
    async step() { order.push('step'); },
    advance(dt) {
      order.push(['advance', dt]);
      frames += 1;
    },
  });
  assert.equal(FRAME_RATE, 60);
  assert.deepEqual(order, [
    'render', 'step', ['advance', 1 / 60],
    'render', 'step', ['advance', 1 / 60],
    'render', 'step', ['advance', 1 / 60],
  ]);
  assert.equal(runRecordLoop.toString().includes('requestAnimationFrame'), false);
});
