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

## Regras
- **Todo vídeo tem no máximo 59 segundos.** Se a narração passar, encurte as pausas entre as frases (pedaços da voz com 0,7 s
  de silêncio entre eles, sem acelerar a voz): ver `narracao-curta.wav` em `fogo/fogo.py` (tempos em TEMPOS).
- Os tripulantes aparecem só no fechamento (decisão do Daniel em 16/12/2026: nas cenas não ficou bom).

## Tripulantes (Lia e Rafa)
`tripulantes/lia-tablet.png`, `tripulantes/lia-extintor.png`, `tripulantes/rafa.png`: recortes com fundo transparente das imagens
geradas no Canva (mídias MAHd3J1DG_I / MAHd3C7jK34 com tablet, MAHd3M5k0KY / MAHd3C1dqiE com extintor).
Função `pessoa()` em `fogo/fogo.py`: respiração leve, pulinho de ênfase nas palavras-chave (`t_palavra`), entram/saem e trocam de pose.
Nova pose = gerar no Canva a partir da imagem MAHd3J1DG_I (mesmos rostos), tirar o fundo, exportar PNG e recortar cada um.
