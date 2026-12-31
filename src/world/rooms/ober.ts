import * as THREE from 'three';
import { lang } from '../../i18n';
import { Builder, paint, picture, textured, type Zone } from '../kit';
import { S, W, shell, windows, speckled, stations, finish } from './shared';

/** Science classroom of the upper school: dark lab benches, white coats' equipment, interactive board with structural formulas */
export async function build(): Promise<Zone> {
  const b = new Builder(1200), w = 15, d = 12, h = 3.6;
  shell(b, { w, d, h, floor: speckled('#8f949a', ['#7f858b', '#a4a9ae'], 6), wall: '#e9edd2', trim: '#4b5257' });
  b.box(4.4, 2.5, 0.08, -1.6, 0.75, -d / 2 + 0.05, '#22262a');
  b.panel(4.2, 2.3, -1.6, 2, -d / 2 + 0.1, S, new THREE.MeshBasicMaterial({ map: picture(1050, 575, (c) => {
    c.fillStyle = '#fbfcfa'; c.fillRect(0, 0, 1050, 575); c.textAlign = 'center'; c.fillStyle = '#d0508a'; c.font = '700 40px Andika, sans-serif';
    c.fillText(lang === 'de' ? 'Skelettformel' : 'Skeletal formula', 620, 60);
    // Citric acid
    c.strokeStyle = c.fillStyle = '#1f2a35'; c.lineWidth = 6; c.font = '700 44px Andika, sans-serif';
    c.beginPath(); c.moveTo(270, 270); c.lineTo(360, 220); c.lineTo(450, 270); c.lineTo(540, 220); c.lineTo(630, 270); c.lineTo(720, 220); c.lineTo(810, 270);
    c.moveTo(360, 220); c.lineTo(360, 140); c.moveTo(372, 220); c.lineTo(372, 140); c.moveTo(720, 220); c.lineTo(720, 140); c.moveTo(732, 220); c.lineTo(732, 140);
    c.moveTo(540, 220); c.lineTo(540, 140); c.moveTo(540, 220); c.lineTo(540, 300); c.stroke();
    c.fillText('HO', 230, 290); c.fillText('OH', 850, 290); c.fillText('O', 366, 128); c.fillText('O', 726, 128); c.fillText('OH', 548, 128); c.fillText('COOH', 540, 346);
    c.font = '700 48px Andika, sans-serif'; c.fillStyle = '#23457f'; c.fillText('f(x) = x² − 4x + 3      E = mc²', 525, 500);
  }) }));
  b.panel(3.4, 2, 4.6, 2.05, -d / 2 + 0.04, S, textured(picture(720, 420, (c) => { // periodic only its shape
    c.fillStyle = '#fff'; c.fillRect(0, 0, 720, 420);
    const colors = ['#f2a6a0', '#f5cf8e', '#f3e58f', '#b9dfa5', '#a5d3e0', '#b9bfe8', '#dcb7e2'];
    const elements = 'H,He,Li,Be,B,C,N,O,F,Ne,Na,Mg,Al,Si,P,S,Cl,Ar,K,Ca,Sc,Ti,V,Cr,Mn,Fe,Co,Ni,Cu,Zn,Ga,Ge,As,Se,Br,Kr,Rb,Sr,Y,Zr,Nb,Mo,Tc,Ru,Rh,Pd,Ag,Cd,In,Sn,Sb,Te,I,Xe'.split(',');
    const place = (i: number): [number, number] => (i === 0 ? [0, 0] : i === 1 ? [17, 0] : i < 18 ? [(i - 2) % 8 < 2 ? (i - 2) % 8 : ((i - 2) % 8) + 10, 1 + Math.floor((i - 2) / 8)] : [(i - 18) % 18, 3 + Math.floor((i - 18) / 18)]);
    c.textAlign = 'center'; c.font = '700 18px Andika, sans-serif';
    elements.forEach((e, i) => { const [x, y] = place(i); c.fillStyle = colors[x % 7]!; c.fillRect(14 + x * 38.5, 60 + y * 62, 36, 58); c.fillStyle = '#222'; c.fillText(e, 32 + x * 38.5, 96 + y * 62); });
    c.font = '700 30px Andika, sans-serif'; c.fillText(lang === 'de' ? 'Periodensystem' : 'Periodic table', 360, 40);
  })));
  const glassware = new THREE.MeshStandardMaterial({ color: '#dff3f6', transparent: true, opacity: 0.45 });
  const bench = (x: number, z: number, bw: number) => {
    b.solid(bw, 0.84, 0.85, x, 0, z, '#d8dbd6'); b.box(bw + 0.1, 0.06, 0.95, x, 0.84, z, '#33383d');
    [['#e24f43', 0.16], ['#3f9bd1', 0.1], ['#6bbf59', 0.13]].forEach(([color, r], i) => {
      const px = x - bw / 2 + 0.5 + i * 0.42;
      b.tube(Number(r) * 0.75, Number(r), 0.28, px, 0.9, z - 0.15, glassware); b.tube(Number(r) * 0.8, Number(r) * 0.95, 0.12, px, 0.905, z - 0.15, String(color));
    });
    b.tube(0.02, 0.02, 0.4, x + bw / 2 - 0.35, 0.9, z, '#b9bec2'); b.box(0.5, 0.02, 0.34, x + bw / 2 - 0.5, 0.9, z + 0.2, '#c9d6db');
  };
  bench(-1.6, -3.9, 3.6);
  for (const x of [-4.6, 1.2]) for (const z of [-1.3, 1.2]) { bench(x, z, 3.2); for (const s of [-0.9, 0, 0.9]) { b.tube(0.18, 0.18, 0.05, x + s, 0.6, z + 0.85, '#d9812b'); b.tube(0.03, 0.12, 0.6, x + s, 0, z + 0.85, '#4b5257'); } }
  // Cupboards with glass doors, skeleton model
  for (let i = 0; i < 3; i++) { b.solid(0.5, 2.1, 1.3, -w / 2 + 0.27, 0, -4 + i * 1.4, '#c9cdc8'); b.box(0.02, 1.1, 1.1, -w / 2 + 0.53, 0.85, -4 + i * 1.4, '#9cc4cf'); }
  windows(b, 7.5, 2.1, w / 2, 1.95, 0, W, 5);
  b.solid(0.5, 0.7, 7.5, w / 2 - 0.27, 0, 0, '#c9cdc8');
  for (let i = 0; i < 4; i++) { b.tube(0.16, 0.12, 0.24, w / 2 - 0.3, 0.7, -2.8 + i * 1.9, '#c46a3f'); b.mesh(new THREE.IcosahedronGeometry(0.28, 0), paint('#5f8f3f'), w / 2 - 0.3, 1.1, -2.8 + i * 1.9); }
  const globe = b.mesh(new THREE.SphereGeometry(0.2, 18, 14), paint('#3f86b8'), -2.9, 1.2, -3.9); globe.rotation.z = 0.4;
  const zone = finish(b, 'ober', w, d, h);
  stations(b, zone, 'ober', [[4.6, -2.8], [4.6, 1.4], [-3.4, 4]], 1.95);
  b.bake();
  return zone;
}
