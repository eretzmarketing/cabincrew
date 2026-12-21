import sys, subprocess, ast
from PIL import Image
nome = sys.argv[1]
out = subprocess.run(["python3", "dif.py", nome, "tempos"], capture_output=True, text=True).stdout.splitlines()
ts = [ (float(l.split()[0]) + float(l.split()[1])) / 2 + 0.6 for l in out if l[0].isdigit()]
subprocess.run(["python3", "dif.py", nome, "quadros", *[f"{t:.2f}" for t in ts]], check=True)
ims = [Image.open(f"quadros/{nome}-{t:.2f}.png").resize((270, 480)) for t in ts]
g = Image.new("RGB", (270 * len(ims), 480), "white")
for i, im in enumerate(ims): g.paste(im, (i * 270, 0))
g.save(f"folha-{nome}.jpg", quality=82)
