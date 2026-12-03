"""Tour narration, one file per stop (Kokoro "Heart", same voice as the films in video/).
Reads the lines from js/tour.js and writes assets/tour/tNN.wav (+5 dB with a limiter). Skips clips that exist.
Run from design/prototype:  python tools/gen_tour_voice.py"""
import subprocess, os
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
src = open(os.path.join(root, 'js', 'tour.js'), encoding='utf-8').read()

def read_lines(s):
    """Every line:'...' string in the file, with backslash-escaped quotes unescaped."""
    out, key, i = [], "line:'", 0
    while True:
        i = s.find(key, i)
        if i < 0:
            return out
        i += len(key)
        buf = []
        while s[i] != "'":
            if s[i] == chr(92):
                i += 1
            buf.append(s[i])
            i += 1
        out.append(''.join(buf))

lines = read_lines(src.split('const TOUR=')[0])  # only the stop data, not the player code
os.makedirs(os.path.join(root, 'assets', 'tour', 'raw'), exist_ok=True)
for i, text in enumerate(lines, 1):
    n = f"t{i:02d}"
    out = os.path.join(root, 'assets', 'tour', f"{n}.wav")
    raw = os.path.join(root, 'assets', 'tour', 'raw', f"{n}.wav")
    if os.path.exists(out):
        continue
    subprocess.run(['npx', '--yes', 'hyperframes@0.8.223', 'tts', text, '-v', 'af_heart', '-s', '1.0', '-o', raw], capture_output=True, shell=True, check=True)
    subprocess.run(['ffmpeg', '-hide_banner', '-y', '-loglevel', 'error', '-i', raw, '-af', 'volume=5dB,alimiter=limit=0.87:level=disabled', out], check=True)
    print(n, flush=True)
print('lines', len(lines))
