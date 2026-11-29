import { createContext, draw } from './gl.js';
import { createMenu } from './menu.js';
import { createParams, randomizeLook } from './params.js';
import { deleteNamed, readStore, saveInto, writeStore } from './presets.js';
import { FRAG as mandalaFrag } from './modes/mandala.js';
import { FRAG as fractalFrag } from './modes/fractal.js';
import { FRAG as kaleidoFrag } from './modes/kaleido.js';
import { FRAG as tunnelFrag } from './modes/tunnel.js';
import { FRAG as organicFrag } from './modes/organic.js';
import { bitrateFor, canStreamToFile, createRecorder, probeEncoderConfig, runRecordLoop } from './record.js';

const FRAGMENTS = {
  mandala: mandalaFrag,
  fractal: fractalFrag,
  kaleido: kaleidoFrag,
  tunnel: tunnelFrag,
  organic: organicFrag,
};

const KEYS = { Digit1: 'mandala', Digit2: 'fractal', Digit3: 'kaleido', Digit4: 'tunnel', Digit5: 'organic' };

const params = createParams();
const canvas = document.querySelector('#stage');
const session = createContext(canvas);
let store = readStore(localStorage);
let menuOpen = true;
let recording = false;
let recordBusy = false;
let liveId = 0;
let simTime = 0;
let presetSerial = 1;

function paint(time) {
  draw(session, params.mode, FRAGMENTS[params.mode], time, params.looks[params.mode]);
}

function jump(mode) {
  params.mode = mode;
  menu.bindLook();
  menu.bindPresets(store[mode].map((row) => row.name));
}

function randomizeCurrent() {
  params.looks[params.mode] = randomizeLook(params.mode);
  menu.bindLook();
}

function savePreset() {
  const look = params.looks[params.mode];
  const preset = { name: `preset ${presetSerial}`, ...look };
  presetSerial += 1;
  store = saveInto(store, params.mode, preset);
  writeStore(localStorage, store);
  menu.bindPresets(store[params.mode].map((row) => row.name));
}

function loadPreset(name) {
  const row = store[params.mode].find((item) => item.name === name);
  if (!row) return;
  params.looks[params.mode] = {
    speed: row.speed,
    hue: row.hue,
    density: row.density,
    glow: row.glow,
    scale: row.scale,
  };
  menu.bindLook();
}

function removePreset(name) {
  store = deleteNamed(store, params.mode, name);
  writeStore(localStorage, store);
  menu.bindPresets(store[params.mode].map((row) => row.name));
}

async function toggleRecord() {
  if (recordBusy) return;
  if (recording) {
    recording = false;
    recordBusy = true;
    menu.setRecording(false);
    return;
  }
  recordBusy = true;
  recording = true;
  menu.setRecording(true);
  cancelAnimationFrame(liveId);
  const started = simTime;
  try {
    const bitrate = bitrateFor(params.quality);
    const probe = typeof VideoEncoder === 'function'
      ? await probeEncoderConfig(bitrate, async (config) => {
        const result = await VideoEncoder.isConfigSupported(config);
        return Boolean(result.supported);
      })
      : null;
    if (probe) console.info('tripulator-2 encoder', probe.codec, probe.hardwareAcceleration, bitrate);
    let recorder = null;
    if (canStreamToFile()) {
      try {
        recorder = await createRecorder(session.gl, { quality: params.quality, probe, stream: true });
        await recorder.start({ initOnly: true });
      } catch (error) {
        console.warn(error);
        recorder = null;
      }
    }
    if (!recorder) {
      recorder = await createRecorder(session.gl, { quality: params.quality, probe, stream: false });
      await recorder.start({ initOnly: true });
    }
    recordBusy = false;
    let clock = started;
    try {
      await runRecordLoop({
        isRecording: () => recording,
        render() { paint(clock); },
        step: () => recorder.step(),
        advance(dt) { clock += dt; },
      });
    } finally {
      recordBusy = true;
      await recorder.stop();
    }
    simTime = clock;
  } catch (error) {
    console.error(error);
  } finally {
    recording = false;
    recordBusy = false;
    menu.setRecording(false);
    liveId = requestAnimationFrame(live);
  }
}

const menu = createMenu(params, document.querySelector('#menu'), {
  jump,
  randomize: randomizeCurrent,
  save: savePreset,
  load: loadPreset,
  remove: removePreset,
  toggleRecord,
});
menu.bindPresets(store[params.mode].map((row) => row.name));

function live(now) {
  if (recording) return;
  const dt = Math.min(0.05, (now - (live.last || now)) / 1000);
  live.last = now;
  simTime += dt || 0;
  paint(simTime);
  if (!recording) liveId = requestAnimationFrame(live);
}

window.addEventListener('keydown', (event) => {
  if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
  if (event.repeat) return;
  if (event.code === 'KeyM') {
    menuOpen = !menuOpen;
    if (menuOpen) menu.show();
    else menu.hide();
  } else if (event.code === 'KeyS') {
    savePreset();
  } else if (event.code === 'KeyR') {
    randomizeCurrent();
  } else if (KEYS[event.code]) {
    jump(KEYS[event.code]);
  }
}, true);

liveId = requestAnimationFrame(live);
setTimeout(() => document.querySelector('#intro')?.remove(), 3800);
