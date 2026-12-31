"""Puts scenes, voice, music and captions together: python3 film/cut.py <folder> <de|en>  →  public/video/"""
import json, math, os, struct, subprocess, sys, wave

folder, lang = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
script = json.load(open(f'{here}/script.json'))
out = f'{here}/../public/video'; os.makedirs(out, exist_ok=True)
RATE, FADE, LEAD = 44100, 0.35, 0.3


def seconds(path):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path]))


def length(scene):
    return sum(float(line.split()[1]) for line in open(f'{folder}/{lang}-{scene["id"]}/list.txt') if line.startswith('duration'))


def music(path, total):
    """Soft plucked chords, made here, so that nobody else has rights to them"""
    n = int(total * RATE); track = [0.0] * n
    chords = [(48, 55, 64, 67, 72), (43, 55, 62, 67, 71), (45, 57, 60, 64, 72), (41, 53, 60, 65, 69)]
    pattern, beat, step = (0, 2, 3, 4, 3, 2, 1, 2), 0.31, 0
    while step * beat < total - 1.5:
        chord = chords[(step // 8) % 4]
        for note, loud in [(chord[pattern[step % 8]], 0.5)] + ([(chord[0] - 12, 0.6)] if step % 8 == 0 else []):
            f, start = 440 * 2 ** ((note - 69) / 12), int(step * beat * RATE)
            for i in range(min(int(1.1 * RATE), n - start)):
                t = i / RATE
                track[start + i] += loud * math.exp(-4.2 * t) * min(1, t * 200) * (math.sin(2 * math.pi * f * t) + 0.25 * math.sin(4 * math.pi * f * t) * math.exp(-6 * t))
        step += 1
    peak = max(abs(x) for x in track) or 1
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
        w.writeframes(b''.join(struct.pack('<h', int(x / peak * 26000)) for x in track))


def stamp(t):
    return f'{int(t // 60):02}:{t % 60:06.3f}'


lengths = [length(s) for s in script]
starts, at = [], 0.0
for l in lengths:
    starts.append(at); at += l - FADE
total = at + FADE
assert total <= 120, f'{total:.1f} s is longer than two minutes'
music(f'{folder}/{lang}-music.wav', total)

args, video, audio = [], [], []
for s in script:
    args += ['-f', 'concat', '-safe', '0', '-i', f'{folder}/{lang}-{s["id"]}/list.txt']
for s in script:
    args += ['-i', f'{folder}/{lang}-{s["id"]}.wav']
args += ['-i', f'{folder}/{lang}-music.wav']
n = len(script)
for i, l in enumerate(lengths):
    video.append(f'[{i}:v]fps=30,scale=1280:720:flags=lanczos,setsar=1,format=yuv420p,trim=duration={l:.3f},setpts=PTS-STARTPTS,fps=30[v{i}]')
    audio.append(f'[{n + i}:a]aresample={RATE},adelay={int((starts[i] + LEAD) * 1000)}[a{i}]')
last = 'v0'
for i in range(1, n):
    video.append(f'[{last}][v{i}]xfade=transition=fade:duration={FADE}:offset={starts[i]:.3f}[x{i}]'); last = f'x{i}'
audio.append(''.join(f'[a{i}]' for i in range(n)) + f'amix=inputs={n}:normalize=0,apad,atrim=duration={total:.3f},asplit[voice][key]')
audio.append(f'[{2 * n}:a]volume=0.22[quiet];[quiet][key]sidechaincompress=threshold=0.02:ratio=6:attack=40:release=500[bed];[voice][bed]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5,afade=t=out:st={total - 1:.3f}:d=1[sound]')
target = f'{out}/gisw-open-world-{lang}'
subprocess.run(['ffmpeg', '-v', 'error', '-y', *args, '-filter_complex', ';'.join(video + audio), '-map', f'[{last}]', '-map', '[sound]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '27',
                '-c:a', 'aac', '-b:a', '96k', '-ar', '44100', '-movflags', '+faststart', '-t', f'{total:.3f}', f'{target}.mp4'], check=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '2.5', '-i', f'{target}.mp4', '-frames:v', '1', '-q:v', '4', f'{target}.jpg'], check=True)
with open(f'{target}.vtt', 'w') as f:
    f.write('WEBVTT\n')
    for s, start in zip(script, starts):
        spoken, text = seconds(f'{folder}/{lang}-{s["id"]}.wav'), s[lang]
        half = text.rfind(' ', 0, len(text) // 2 + 8) if len(text) > 84 else -1
        parts = [text] if half < 0 else [text[:half], text[half + 1:]]
        t = start + LEAD
        for part in parts:
            d = spoken * len(part) / sum(map(len, parts)); f.write(f'\n{stamp(t)} --> {stamp(t + d)}\n{part}\n'); t += d
print(f'{target}.mp4  {total:.1f} s  {os.path.getsize(target + ".mp4") / 1e6:.1f} MB')
