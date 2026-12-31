import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { placeOf } from '../src/place';
import { clock, pickType } from '../src/recorder';
import { speechState } from '../src/speech';

const me = { x: 1003.449, z: -20.55, name: 'Mia' }, view = { yaw: 3.14159 + 4 * Math.PI, pitch: 0.2249, distance: 3.96 };

describe('what goes along with feedback', () => {
  const place = placeOf('kiga', 1000, me, view, 58.7, '96c7e8f');
  it('is the place as the script for pictures takes it, and nothing about the player', () => {
    expect(place).toEqual({ zone: 'kiga', x: 3.4, z: -20.6, yaw: 3.14, pitch: 0.22, dist: 4, fps: 59, version: '96c7e8f' });
    // The script adds the position of the room itself.
    expect(readFileSync('e2e/shots.mjs', 'utf8')).toContain('kiga: 1000');
  });
  it('leaves room for the four details the SDK adds', () => expect(Object.keys(place).length).toBeLessThanOrEqual(8));
  it('has no version without git, and no minus zero', () => expect(placeOf('campus', 0, { x: -0.01, z: 0 }, { ...view, yaw: -0.001 }, 60, '')).toEqual({ zone: 'campus', x: 0, z: 0, yaw: 0, pitch: 0.22, dist: 4, fps: 60 }));
});

describe('recording', () => {
  it('takes what the browser can do, small formats first', () => {
    expect(pickType(() => true)).toBe('audio/webm;codecs=opus');
    expect(pickType((type) => type.startsWith('audio/mp4'))).toBe('audio/mp4;codecs=mp4a.40.2'); // older Safari
    expect(pickType((type) => type === 'audio/mp4')).toBe('audio/mp4');
    expect(pickType(() => false)).toBeUndefined();
  });
  it('shows the time', () => expect([0, 7.9, 60, 90].map(clock)).toEqual(['0:00', '0:07', '1:00', '1:30']));
});

describe('speech to text', () => {
  const browser = (Speech: unknown) => Object.assign(globalThis, { SpeechRecognition: Speech, webkitSpeechRecognition: Speech });
  it('is only offered where it runs on the device', async () => {
    const asked: unknown[] = [], available = async (options: unknown) => { asked.push(options); return 'available'; }, install = async () => true;
    browser(undefined); expect(await speechState('de')).toBe('none');
    browser(class { static available = available; static install = install; }); expect(await speechState('de')).toBe('none'); // cannot promise to stay on the device
    browser(class { get processLocally() { return false; } }); expect(await speechState('de')).toBe('none');
    expect(asked).toEqual([]);
    browser(class { static available = available; static install = install; get processLocally() { return false; } });
    expect(await speechState('de')).toBe('ready');
    expect(asked).toEqual([{ langs: ['de-DE'], processLocally: true }]);
    browser(class { static available = async () => 'downloadable'; static install = install; get processLocally() { return false; } }); expect(await speechState('en')).toBe('download');
    browser(class { static available = async () => { throw new Error('no'); }; static install = install; get processLocally() { return false; } }); expect(await speechState('en')).toBe('none');
    browser(undefined);
  });
});
