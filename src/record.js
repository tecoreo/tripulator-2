export const FRAME_RATE = 60;

export const BITRATES = {
  low: 35_000_000,
  medium: 55_000_000,
  high: 90_000_000,
};

export const CODEC_CANDIDATES = ['avc1.640034', 'avc1.640033'];
export const HARDWARE_CANDIDATES = ['prefer-hardware', 'no-preference'];

export function bitrateFor(quality) {
  return BITRATES[quality] ?? BITRATES.medium;
}

export function encoderOptionsFor(quality, { webCodecs, codec, hardwareAcceleration }) {
  // canvas-record estimateBitRate(1920, 1080, 60, 4, "variable") is 26000000.
  // It is applied before encoderOptions is spread. A take left on that estimate fails review.
  const bitrate = bitrateFor(quality);
  if (!webCodecs) return { kbps: bitrate / 1000 };
  return {
    bitrate,
    bitrateMode: 'variable',
    latencyMode: 'quality',
    codec,
    hardwareAcceleration,
  };
}

export async function probeEncoderConfig(bitrate, isSupported) {
  for (const codec of CODEC_CANDIDATES) {
    for (const hardwareAcceleration of HARDWARE_CANDIDATES) {
      try {
        const supported = await isSupported({
          codec,
          width: 1920,
          height: 1080,
          bitrate,
          framerate: FRAME_RATE,
          bitrateMode: 'variable',
          latencyMode: 'quality',
          hardwareAcceleration,
        });
        if (supported) return { codec, hardwareAcceleration };
      } catch (error) {
        console.warn('tripulator-2 probe failed', codec, hardwareAcceleration, error);
      }
    }
  }
  console.warn('tripulator-2 probe exhausted; last attempt keeps the selected bitrate', bitrate);
  return { codec: CODEC_CANDIDATES[0], hardwareAcceleration: HARDWARE_CANDIDATES[1] };
}

export async function runRecordLoop({ isRecording, render, step, advance }) {
  while (isRecording()) {
    render();
    await step();
    advance(1 / FRAME_RATE);
  }
}

export function canStreamToFile() {
  return typeof window !== 'undefined' && typeof window.showSaveFilePicker === 'function';
}

export async function createRecorder(gl, { quality, probe, stream }) {
  const { Recorder } = await import('canvas-record/src/Recorder.js');
  const webCodecs = typeof VideoEncoder === 'function';
  const choice = probe || { codec: CODEC_CANDIDATES[0], hardwareAcceleration: HARDWARE_CANDIDATES[1] };
  const encoder = webCodecs
    ? new (await import('canvas-record/src/encoders/WebCodecsEncoder.js')).default()
    : new (await import('canvas-record/src/encoders/H264MP4Encoder.js')).default();
  return new Recorder(gl, {
    name: 'tripulator-2',
    duration: Infinity,
    frameRate: FRAME_RATE,
    extension: 'mp4',
    target: stream ? 'file-system' : 'in-browser',
    download: !stream,
    encoder,
    encoderOptions: encoderOptionsFor(quality, {
      webCodecs,
      codec: choice.codec,
      hardwareAcceleration: choice.hardwareAcceleration,
    }),
  });
}
