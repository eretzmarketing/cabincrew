import subprocess, json
def desenhar(c, cx, cy, lado, texto):
    out = subprocess.run(["node", "-e", "const Q=require('qrcode');const q=Q.create(process.argv[1],{errorCorrectionLevel:'M'});console.log(JSON.stringify({n:q.modules.size,d:Array.from(q.modules.data)}))", texto], capture_output=True, text=True, cwd="/home/claude/cabincrew").stdout
    j = json.loads(out); n = j["n"]; m = 2; k = lado / (n + 2 * m); x0, y0 = cx - lado / 2, cy - lado / 2
    c.set_source_rgb(1, 1, 1); c.rectangle(x0, y0, lado, lado); c.fill(); c.set_source_rgb(0x23/255, 0x2a/255, 0x3d/255)
    for y in range(n):
        for x in range(n):
            if j["d"][y * n + x]: c.rectangle(x0 + (x + m) * k, y0 + (y + m) * k, k + 0.3, k + 0.3)
    c.fill()
