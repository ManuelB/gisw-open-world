import { Builder, paint, type Zone } from '../kit';
import { finish, shell } from './shared';

/** Assembly hall. Only a shell so far. */
export async function build(): Promise<Zone> {
  const b = new Builder(1400);
  shell(b, { w: 30, d: 24, h: 8, floor: paint('#a9a49a'), wall: '#cfcac0', trim: '#8a8578' });
  const zone = finish(b, 'aula', 30, 24, 8);
  b.bake();
  return zone;
}
