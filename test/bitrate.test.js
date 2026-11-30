import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BITRATES,
  CODEC_CANDIDATES,
  HARDWARE_CANDIDATES,
  bitrateFor,
  encoderOptionsFor,
  probeEncoderConfig,
} from '../src/record.js';

test('bitrate table is 35, 55, and 90 Mbps and that value is encoderOptions.bitrate', () => {
  assert.deepEqual(BITRATES, { low: 35_000_000, medium: 55_000_000, high: 90_000_000 });
  for (const [quality, bitrate] of Object.entries(BITRATES)) {
    assert.equal(bitrateFor(quality), bitrate);
    const options = encoderOptionsFor(quality, {
      webCodecs: true,
      codec: 'avc1.640034',
      hardwareAcceleration: 'prefer-hardware',
    });
    assert.equal(options.bitrate, bitrate);
    assert.equal(options.bitrateMode, 'variable');
    assert.equal(options.latencyMode, 'quality');
    const wasm = encoderOptionsFor(quality, { webCodecs: false });
    assert.equal(wasm.kbps, bitrate / 1000);
    assert.equal('bitrate' in wasm, false);
  }
});

test('a thrown prefer-hardware probe resolves the next pair', async () => {
  const choice = await probeEncoderConfig(90_000_000, async (config) => {
    assert.equal(config.bitrate, 90_000_000);
    if (config.codec === 'avc1.640034' && config.hardwareAcceleration === 'prefer-hardware') {
      throw new Error('unsupported');
    }
    return config.codec === 'avc1.640034' && config.hardwareAcceleration === 'no-preference';
  });
  assert.deepEqual(choice, { codec: 'avc1.640034', hardwareAcceleration: 'no-preference' });
});

test('codec and hardware probes try the locked order', async () => {
  const seen = [];
  const choice = await probeEncoderConfig(90_000_000, async (config) => {
    seen.push([config.codec, config.hardwareAcceleration]);
    return config.codec === 'avc1.640033' && config.hardwareAcceleration === 'no-preference';
  });
  assert.deepEqual(seen, [
    ['avc1.640034', 'prefer-hardware'],
    ['avc1.640034', 'no-preference'],
    ['avc1.640033', 'prefer-hardware'],
    ['avc1.640033', 'no-preference'],
  ]);
  assert.deepEqual(CODEC_CANDIDATES, ['avc1.640034', 'avc1.640033']);
  assert.deepEqual(HARDWARE_CANDIDATES, ['prefer-hardware', 'no-preference']);
  assert.equal(choice.codec, 'avc1.640033');
  assert.equal(choice.hardwareAcceleration, 'no-preference');
});

test('shipped record and menu modules match the encoder contract', () => {
  const record = readFileSync(new URL('../src/record.js', import.meta.url), 'utf8');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const menu = readFileSync(new URL('../src/menu.js', import.meta.url), 'utf8');
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(pkg.dependencies['canvas-record'], '6.0.1');
  assert.equal(record.includes('FFmpegEncoder'), false);
  assert.equal(record.includes('requestAnimationFrame'), false);
  assert.equal(record.includes('WebCodecsEncoder'), true);
  assert.equal(record.includes('H264MP4Encoder'), true);
  assert.match(record, /kbps: bitrate \/ 1000/);
  assert.match(record, /latencyMode: 'quality'/);
  assert.match(record, /bitrateMode: 'variable'/);
  assert.ok(record.indexOf('avc1.640034') < record.indexOf('avc1.640033'));
  assert.ok(record.indexOf('prefer-hardware') < record.indexOf('no-preference'));
  const optionsAt = record.indexOf('function encoderOptionsFor');
  const estimateAt = record.indexOf('26000000');
  assert.ok(optionsAt !== -1 && estimateAt !== -1);
  assert.ok(Math.abs(optionsAt - estimateAt) <= 600);
  assert.match(main, /initOnly:\s*true/);
  assert.match(main, /recordBusy = true/);
  assert.match(main, /KeyR'\) \{\s*randomizeCurrent\(\)/);
  assert.equal(/KeyR[\s\S]{0,40}toggleRecord/.test(main), false);
  assert.match(menu, /title: 'Laboratory'/);
  assert.match(menu, /Long High takes want the save dialog\./);
  assert.match(menu, /name\('Record'\)/);
});
