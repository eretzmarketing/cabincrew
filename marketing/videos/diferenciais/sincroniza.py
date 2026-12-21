import subprocess, re, sys, json
nome = sys.argv[1]; n_falas = int(sys.argv[2]); src = f"audio/{nome}.mp3"
dur = float(subprocess.run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",src],capture_output=True,text=True).stdout)
def sil(d):
    e = subprocess.run(["ffmpeg","-i",src,"-af",f"silencedetect=noise=-45dB:d={d}","-f","null","-"],capture_output=True,text=True).stderr
    return [float(x) for x in re.findall(r"silence_start: ([\d.]+)", e)], [float(x) for x in re.findall(r"silence_end: ([\d.]+)", e)]
for d in (0.9, 0.8, 0.7, 1.0, 0.6):
    st, en = sil(d)
    # pausas internas: começo > 0.2 e fim < dur-0.2
    gaps = [(s, e) for s, e in zip(st, en) if s > 0.2 and e < dur - 0.05]
    if len(gaps) == n_falas - 1: break
else:
    sys.exit(f"{nome}: achei {len(gaps)+1} falas, esperava {n_falas}")
s0, e0 = sil(0.08)
ini0 = e0[0] if s0 and s0[0] < 0.05 else 0.0
fimN = st[-1] if st and st[-1] > gaps[-1][1] + 0.5 and len(st) > len(gaps) else dur
ini = [ini0] + [g[1] for g in gaps]; fim = [g[0] for g in gaps] + [fimN]
segs = [(max(0, a - 0.08), min(dur, b + 0.08)) for a, b in zip(ini, fim)]
GAP, O = 0.7, 0.3
t = O; tempos = []
for a, b in segs:
    d = b - a; tempos.append((round(t + 0.08, 2), round(t + d - 0.08, 2))); t += d + GAP
inp = ["-f","lavfi","-t",str(O),"-i","anullsrc=r=44100:cl=mono"]; filt = []; ordem = "[0:a]"; k = 1
for i, (a, b) in enumerate(segs):
    inp += ["-i", src]; filt.append(f"[{k}:a]atrim={a}:{b},asetpts=N/SR/TB,aformat=sample_rates=44100:channel_layouts=mono[s{i}]"); ordem += f"[s{i}]"; k += 1
    if i < len(segs) - 1:
        inp += ["-f","lavfi","-t",str(GAP),"-i","anullsrc=r=44100:cl=mono"]; ordem += f"[{k}:a]"; k += 1
filt.append(f"{ordem}concat=n={k}:v=0:a=1[out]")
subprocess.run(["ffmpeg","-v","error","-y",*inp,"-filter_complex",";".join(filt),"-map","[out]",f"audio/{nome}-curta.wav"],check=True)
open(f"tempos/{nome}.txt","w").write(repr(tempos))
print(nome, "falas", len(segs), "fim da fala", tempos[-1][1])
