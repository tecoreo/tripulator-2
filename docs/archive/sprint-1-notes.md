# Sprint-1 notes

- `encoderOptions.bitrate` is applied after canvas-record’s estimate, so 35 / 55 / 90 Mbps replace the library’s 26 Mbps figure. A High take can still be written by Chrome as H.264 High level 4.2 at a much lower average bitrate. That is the encoder’s SPS, not the 26 Mbps estimate. Leave the probe at `avc1.640034` then `avc1.640033`, and `prefer-hardware` then `no-preference`.
- Chrome treats `prefer-hardware` as required. If configure fails, retry `no-preference`.
- Do not call `recorder.stop()` before the first `step()`. The muxer is still pending, and finalize throws. Cancel that unstarted muxer. A save-dialog cancel is an abort, not a cue to start the in-memory download.
- lil-gui paints buttons with `--widget-color` and labels with `--text-color`. Those two have to differ. A disabled row is drawn at opacity 0.5 unless the page overrides it.
