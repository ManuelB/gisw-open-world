import type { Landmark } from './exercise';

const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]] as const;

/** Webcam -> pose worker -> landmarks, plus the mirrored picture with the skeleton. Nothing of it leaves the device. */
export class PoseTracker {
  onPose: (image: Landmark[] | null, world: Landmark[] | null, time: number) => void = () => {};
  private readonly video = Object.assign(document.createElement('video'), { playsInline: true, muted: true });
  private worker: Worker | null = null;
  private stream: MediaStream | null = null;
  private busy = false;
  private stopped = false;
  private last = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {}

  async start(): Promise<void> {
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } });
    if (this.stopped) return this.stop();
    this.video.srcObject = this.stream;
    await this.video.play();
    this.canvas.width = 480;
    this.canvas.height = Math.round((480 * this.video.videoHeight) / this.video.videoWidth) || 360;
    this.draw(null);
    // The graphics card is usually faster, but not every browser offers it to workers.
    try { await this.launch('GPU'); } catch { await this.launch('CPU'); }
    if (this.stopped) return this.stop();
    this.next();
  }

  stop(): void {
    this.stopped = true;
    this.stream?.getTracks().forEach((track) => track.stop());
    this.video.srcObject = null;
    this.worker?.terminate();
    this.worker = null;
  }

  private launch(delegate: 'GPU' | 'CPU'): Promise<void> {
    this.worker?.terminate();
    const worker = (this.worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
    return new Promise((resolve, reject) => {
      const patience = setTimeout(() => reject(new Error('The pose model takes too long.')), 60_000);
      worker.onerror = (event) => reject(new Error(event.message));
      worker.onmessage = ({ data }) => {
        clearTimeout(patience);
        if (data.type === 'ready') return resolve();
        this.busy = false;
        if (data.type === 'error') return reject(new Error(data.message));
        if (this.stopped) return;
        this.draw(data.image);
        this.onPose(data.image, data.world, data.time);
      };
      worker.postMessage({ type: 'init', delegate, modelUrl: new URL(`${import.meta.env.BASE_URL}mediapipe/pose_landmarker_lite.task`, document.baseURI).href });
    });
  }

  private next(): void {
    if (this.stopped) return;
    this.video.requestVideoFrameCallback(() => {
      this.next();
      if (this.busy || !this.worker) return;
      this.busy = true;
      createImageBitmap(this.video).then((bitmap) => {
        this.last = Math.max(this.last + 1, performance.now());
        if (this.worker) this.worker.postMessage({ type: 'frame', bitmap, time: this.last }, [bitmap]); else bitmap.close();
      }).catch(() => { this.busy = false; });
    });
  }

  private draw(points: Landmark[] | null): void {
    const { width, height } = this.canvas, c = this.canvas.getContext('2d')!;
    c.save();
    c.translate(width, 0);
    c.scale(-1, 1);
    c.drawImage(this.video, 0, 0, width, height);
    if (points) {
      c.lineWidth = 6;
      c.lineCap = 'round';
      c.strokeStyle = '#ffc933';
      for (const [a, b] of BONES) {
        const p = points[a], q = points[b];
        if (!p || !q || Math.min(p.visibility ?? 1, q.visibility ?? 1) < 0.4) continue;
        c.beginPath();
        c.moveTo(p.x * width, p.y * height);
        c.lineTo(q.x * width, q.y * height);
        c.stroke();
      }
    }
    c.restore();
  }
}
