export interface Recording { file: Blob; seconds: number }

export const MAX_SECONDS = 90;
/** The SDK takes 950 kB. Safari may ignore the low bit rate, so the size is watched as well. */
const MAX_BYTES = 900_000, BITS = 16_000;
/** Safari has long only known mp4. */
const TYPES = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4;codecs=mp4a.40.2', 'audio/mp4'];
export const pickType = (supported: (type: string) => boolean): string | undefined => TYPES.find(supported);
/** 0:07 */
export const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** Records the microphone for feedback. It is only open while recording. */
export class Recorder {
  private recorder: MediaRecorder | null = null;
  private track: MediaStreamTrack | null = null;
  private context: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private began = 0;
  private stopped: Promise<Recording | null> = Promise.resolve(null);

  static get possible(): boolean { return !!globalThis.MediaRecorder && !!navigator.mediaDevices?.getUserMedia && !!pickType((type) => MediaRecorder.isTypeSupported(type)); }
  get running(): boolean { return this.recorder?.state === 'recording'; }
  get seconds(): number { return this.running ? (performance.now() - this.began) / 1000 : 0; }
  /** From 0 to 1, for the display */
  get level(): number {
    if (!this.analyser) return 0;
    const wave = new Float32Array(this.analyser.fftSize);
    this.analyser.getFloatTimeDomainData(wave);
    return Math.min(1, Math.sqrt(wave.reduce((sum, v) => sum + v * v, 0) / wave.length) * 2.5);
  }

  /**
   * `shared` is the microphone of the video chat, if it is on. A copy of it is recorded, because on iPhones a second
   * microphone would silence the first one. The copy can be stopped without stopping the chat.
   * Returns the sound for the recognition of speech. It goes on with silence when the microphone is off, because the
   * last words are only recognized a moment later. `close` ends it.
   */
  async start(shared: MediaStreamTrack | null): Promise<MediaStreamTrack> {
    const track = shared?.clone() ?? (await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } })).getAudioTracks()[0]!;
    track.enabled = true;
    const stream = new MediaStream([track]), chunks: Blob[] = [];
    let bytes = 0;
    try {
      const recorder = new MediaRecorder(stream, { mimeType: pickType((type) => MediaRecorder.isTypeSupported(type))!, audioBitsPerSecond: BITS });
      recorder.ondataavailable = ({ data }) => { chunks.push(data); bytes += data.size; if (bytes > MAX_BYTES) this.stop(); };
      this.stopped = new Promise((done) => {
        recorder.onstop = () => {
          const seconds = Math.min(MAX_SECONDS, (performance.now() - this.began) / 1000), file = new Blob(chunks, { type: recorder.mimeType.split(';')[0]! });
          this.release();
          done(file.size ? { file, seconds } : null);
        };
      });
      recorder.start(1000);
      this.recorder = recorder;
    } catch (error) { track.stop(); throw error; }
    this.track = track;
    this.began = performance.now();
    track.onended = () => void this.stop(); // unplugged, or taken away by the system
    try {
      this.context = new AudioContext();
      this.analyser = this.context.createAnalyser();
      const source = this.context.createMediaStreamSource(stream), copy = this.context.createMediaStreamDestination();
      source.connect(this.analyser);
      source.connect(copy);
      return copy.stream.getAudioTracks()[0]!;
    } catch { return track; } // then there is no level
  }
  stop(): Promise<Recording | null> {
    if (this.running) this.recorder!.stop();
    return this.stopped;
  }
  close(): void {
    void this.context?.close();
    this.context = this.analyser = null;
  }
  private release(): void {
    this.track?.stop();
    this.track = this.recorder = null;
  }
}
