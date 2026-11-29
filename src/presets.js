import { MODES } from './params.js';

export const PRESET_KEY = 'tripulator-2-presets';

const NUMBER_FIELDS = ['speed', 'hue', 'density', 'glow', 'scale'];

export function emptyStore() {
  return Object.fromEntries(MODES.map((mode) => [mode, []]));
}

export function normalizePreset(input) {
  const preset = { name: String(input?.name || 'preset') };
  for (const field of NUMBER_FIELDS) preset[field] = Number(input?.[field]);
  return preset;
}

function copyStore(store) {
  const next = emptyStore();
  for (const mode of MODES) next[mode] = (store?.[mode] || []).map(normalizePreset);
  return next;
}

export function saveInto(store, mode, preset) {
  const next = copyStore(store);
  next[mode] = [...next[mode], normalizePreset(preset)];
  return next;
}

export function deleteNamed(store, mode, name) {
  const next = copyStore(store);
  next[mode] = next[mode].filter((row) => row.name !== name);
  return next;
}

export function serialize(store) {
  return JSON.stringify(copyStore(store));
}

export function parseStore(text) {
  let data = {};
  try {
    data = JSON.parse(text || '{}');
  } catch {
    data = {};
  }
  return copyStore(data);
}

export function readStore(storage) {
  return parseStore(storage.getItem(PRESET_KEY) || '');
}

export function writeStore(storage, store) {
  storage.setItem(PRESET_KEY, serialize(store));
}
