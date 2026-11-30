import GUI from 'lil-gui';
import { DENSITY, MODES, scaleRange } from './params.js';

export function createMenu(params, stage, actions) {
  const gui = new GUI({ container: stage, title: 'Laboratory' });
  const modes = gui.addFolder('Mode');
  for (const mode of MODES) {
    const name = mode;
    modes.add({ go() { actions.jump(name); } }, 'go').name(`${MODES.indexOf(mode) + 1} ${mode}`);
  }
  const recordingNote = { message: 'Long High takes want the save dialog.' };
  gui.add(recordingNote, 'message').name('Recording').disable();
  gui.add(params, 'quality', { Low: 'low', Medium: 'medium', High: 'high' }).name('Quality');
  const lookFolder = gui.addFolder('Look');
  let presetFolder = gui.addFolder('Presets');
  let presetControl = null;
  const picker = { name: '' };

  function bindLook() {
    [...lookFolder.controllers].forEach((controller) => controller.destroy());
    const look = params.looks[params.mode];
    const density = DENSITY[params.mode];
    const scale = scaleRange(params.mode);
    lookFolder.add(look, 'speed', 0.15, 1.2, 0.01).name('Speed');
    lookFolder.add(look, 'hue', 0, 1, 0.01).name('Hue');
    lookFolder.add(look, 'density', density.min, density.max, 1).name('Density');
    lookFolder.add(look, 'glow', 0.6, 1.8, 0.01).name('Glow');
    lookFolder.add(look, 'scale', scale[0], scale[1], 0.01).name('Scale');
  }

  function bindPresets(names) {
    if (presetControl) {
      presetControl.destroy();
      presetControl = null;
    }
    if (!names.length) return;
    picker.name = names.includes(picker.name) ? picker.name : names[0];
    presetControl = presetFolder.add(picker, 'name', names).name('Preset');
  }

  const record = { label: 'Record', go() { actions.toggleRecord(); } };
  const recordButton = gui.add(record, 'go').name('Record');
  gui.add({ go() { actions.randomize(); } }, 'go').name('Randomize');
  gui.add({ go() { actions.save(); } }, 'go').name('Save');
  gui.add({ go() { actions.load(picker.name); } }, 'go').name('Load');
  gui.add({ go() { actions.remove(picker.name); } }, 'go').name('Delete');

  bindLook();

  return {
    gui,
    bindLook,
    bindPresets,
    setRecording(on) {
      recordButton.name(on ? 'Stop' : 'Record');
    },
    show() { gui.show(); },
    hide() { gui.hide(); },
  };
}
