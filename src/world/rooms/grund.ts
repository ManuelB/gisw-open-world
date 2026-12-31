import { Builder, picture, textured, type Zone } from '../kit';
import { S, E, W, WOOD, WOOD_DARK, shell, windows, speckled, bookcase, chair, table, chalk, stations, finish } from './shared';

/** Elementary classroom with the library corner: bookcases, red bench, round navy rug, tall windows with black frames */
export async function build(): Promise<Zone> {
  const b = new Builder(1100), w = 15, d = 11, h = 3.6;
  shell(b, { w, d, h, floor: speckled('#a9a59b', ['#97938a', '#bdb9ae'], 6), wall: '#efeadd', trim: '#5a4a3a' });
  windows(b, 9, 2.6, w / 2, 1.9, -0.5, W, 6);
  b.box(0.5, 0.05, 9, w / 2 - 0.3, 0.75, -0.5, WOOD); b.block(w / 2 - 0.25, -0.5, 0.5, 9);
  for (let i = 0; i < 4; i++) chair(b, w / 2 - 0.95, -3.6 + i * 2.1, E, 0.42, WOOD_DARK);
  // Library corner
  bookcase(b, 3.2, 2.2, 5.5, -5.3, S); bookcase(b, 3.2, 2.2, 2.2, -5.3, S);
  b.rug(4, 4, 4.3, -2.3, speckled('#26375c', ['#4d6494', '#1a2745'], 1), true);
  b.solid(2, 0.18, 1, 4.6, 0.28, -3.2, '#c0473d'); b.box(0.12, 0.62, 1.05, 3.55, 0, -3.2, WOOD_DARK); b.box(0.12, 0.62, 1.05, 5.65, 0, -3.2, WOOD_DARK);
  b.box(0.42, 0.04, 0.3, 4.3, 0.46, -3.1, '#2e6da4'); b.box(0.42, 0.04, 0.3, 4, 0.03, -1.7, '#f0b323').rotation.y = 0.5; b.box(0.42, 0.04, 0.3, 4.8, 0.03, -1.4, '#3b7d4f').rotation.y = -0.4;
  // Classroom
  b.panel(5, 1.7, -3.6, 1.85, -d / 2 + 0.05, S, chalk(1280, 440, (c) => {
    c.fillStyle = '#f7f7f2'; c.font = '700 76px Andika, sans-serif'; c.fillText('Aa Bb Cc Dd Ee Ff Gg', 640, 110);
    c.fillStyle = '#f0dfa0'; c.font = '700 96px Andika, sans-serif'; c.fillText('der · die · das', 640, 240); c.fillStyle = '#a9d9a4'; c.fillText('7 · 8 = ?', 640, 370);
  }, '#2c4f3f'));
  b.box(5.2, 0.06, 0.12, -3.6, 0.95, -d / 2 + 0.08, WOOD);
  for (const x of [-5.6, -2.6]) for (const z of [-2.9, -0.4]) {
    table(b, 2, 0.8, 0.68, x, z, '#e0b980');
    for (const s of [-0.5, 0.5]) chair(b, x + s, z + 0.75, Math.PI, 0.4, WOOD_DARK);
    b.box(0.3, 0.02, 0.42, x - 0.5, 0.68, z, '#ffffff'); b.box(0.3, 0.02, 0.42, x + 0.45, 0.68, z, '#fdf3c4');
    const pencils = b.tube(0.05, 0.05, 0.3, x, 0.6, z - 0.2, ['#c9a0a0', '#7f9bc9'][Math.abs(x) > 4 ? 0 : 1]!); pencils.rotation.z = Math.PI / 2; pencils.position.y = 0.73;
  }
  // Open shelf with boxes
  b.solid(0.42, 1.5, 3.4, -w / 2 + 0.25, 0, 1.9, WOOD);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) b.box(0.06, 0.34, 0.66, -w / 2 + 0.48, 0.1 + k * 0.47, 0.65 + i * 0.84, ['#c8402f', '#f0b323', '#3f9150', '#2e6da4', '#efe9dc'][(i * 2 + k) % 5]!);
  const art = textured(picture(1024, 256, (c) => ['🍁', '🦊', '🏰', '🚀', '🐢'].forEach((e, i) => {
    c.fillStyle = ['#fbe3b0', '#dff0d2', '#d8e6f5', '#f6d5d0', '#e6def5'][i]!; c.fillRect(i * 205 + 8, 20, 188, 216); c.font = '110px "Noto Color Emoji", sans-serif'; c.textAlign = 'center'; c.fillText(e, i * 205 + 102, 168);
  })), { transparent: true });
  b.panel(4.4, 1.1, -w / 2 + 0.03, 2.4, 1.9, E, art); b.panel(4.4, 1.1, 4.6, 1.9, d / 2 - 0.03, Math.PI, art);
  const zone = finish(b, 'grund', w, d, h);
  stations(b, zone, 'grund', [[-4.1, 2.6], [3.6, -1.6], [3.4, 2.9]], 1.95);
  b.bake();
  return zone;
}
