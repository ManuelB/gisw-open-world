// Runs the pose model off the main thread, so that it never costs a frame.
import { PoseLandmarker } from '@mediapipe/tasks-vision';
import loaderUrl from '@mediapipe/tasks-vision/wasm/vision_wasm_module_internal.js?url';
import binaryUrl from '@mediapipe/tasks-vision/wasm/vision_wasm_module_internal.wasm?url';

// MediaPipe reports usage metrics to Google. GitHub Pages cannot send a policy for workers, so they are stopped here.
const originalFetch = self.fetch;
self.fetch = (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input, self.location.href);
  return url.origin === self.location.origin ? originalFetch(input, init) : Promise.reject(new TypeError('Blocked'));
};

let landmarker: PoseLandmarker | null = null;
async function init(modelUrl: string, delegate: 'GPU' | 'CPU'): Promise<void> {
  const absolute = (url: string) => new URL(url, self.location.href).href;
  try {
    landmarker = await PoseLandmarker.createFromOptions(
      { wasmLoaderPath: absolute(loaderUrl), wasmBinaryPath: absolute(binaryUrl) },
      { baseOptions: { modelAssetPath: modelUrl, delegate }, runningMode: 'VIDEO', numPoses: 1 });
    postMessage({ type: 'ready' });
  } catch (error) {
    postMessage({ type: 'error', message: String(error) });
  }
}
addEventListener('message', ({ data }) => {
  if (data.type === 'init') return void init(data.modelUrl, data.delegate);
  try {
    const result = landmarker?.detectForVideo(data.bitmap, data.time);
    postMessage({ type: 'pose', time: data.time, image: result?.landmarks[0] ?? null, world: result?.worldLandmarks[0] ?? null });
  } catch (error) {
    postMessage({ type: 'error', message: String(error) });
  } finally {
    data.bitmap.close();
  }
});
