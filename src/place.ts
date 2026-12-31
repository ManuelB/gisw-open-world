/** What helps to find the place again. In the form that e2e/shots.mjs takes, so no names and nothing about others. */
export interface Place { zone: string; x: number; z: number; yaw: number; pitch: number; dist: number; fps: number; version?: string }
/** `ox` is where the room lies in the world. x and z count from its middle. */
export function placeOf(zone: string, ox: number, me: { x: number; z: number }, view: { yaw: number; pitch: number; distance: number }, fps: number, version: string): Place {
  const round = (value: number, digits: number) => Number(value.toFixed(digits)) || 0, full = 2 * Math.PI;
  return {
    zone, x: round(me.x - ox, 1), z: round(me.z, 1), yaw: round(view.yaw - full * Math.round(view.yaw / full), 2), pitch: round(view.pitch, 2), dist: round(view.distance, 1),
    fps: Math.round(fps), ...(version ? { version } : {}),
  };
}
