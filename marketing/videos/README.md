# Vídeos explicativos (9:16, 30 fps) · Cabin Crew

Animações desenhadas com cairo (`pip install cairocffi`) e montadas com ffmpeg. Fonte Inter Display.
- `portas/video.py`: "Portas em automático e em manual" (base: moldura, legendas palavra por palavra, utilitários).
- `fogo/fogo.py`: "Os 4 jeitos de apagar o fogo" (reaproveita a base de `portas/`).

Fluxo de um vídeo novo:
1. Roteiro em `videos/narracoes/<nome>.txt` (uma frase por linha) → commit/push → deploy.
2. Daniel gera a voz no servidor: `su - cabincrew -c "bash ~/htdocs/cabincrew.com.br/deploy/gerar-audios.sh --video <nome>"`
   (mesmo narrador das aulas; 1,2 s de silêncio entre as frases) e manda o MP3.
3. Tempos das frases: `ffmpeg -i narracao.mp3 -af silencedetect=noise=-45dB:d=0.9 -f null -` → TEMPOS no script (+0,3 s).
4. `python3 <script> quadros 3 10 ...` para conferir; `python3 <script> render`; juntar a voz:
   `ffmpeg -i final.mp4 -i narracao.mp3 -filter_complex "[1:a]adelay=300|300,apad[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 160k -shortest final-com-voz.mp4`
