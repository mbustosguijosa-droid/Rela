#!/bin/bash
# Monta los borradores 1 y 3 a partir de los clips grabados y los rótulos
set -e
cd "$(dirname "$0")"
mkdir -p seg out
ENC="-c:v libx264 -preset veryfast -crf 18 -pix_fmt yuv420p -r 30 -an"
ov() { # ov entrada rotulo salida [filtro previo]
  ffmpeg -loglevel error -y -i "$1" -i "$2" -filter_complex "[0:v]${4:-null}[b];[b][1:v]overlay=0:0,setsar=1" $ENC "$3"
}
still() { # still imagen segundos salida [zoom]
  ffmpeg -loglevel error -y -loop 1 -t "$2" -i "$1" -vf "scale=1080:1920,zoompan=z='min(zoom+${4:-0},1.10)':d=1:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=1080x1920:fps=30,setsar=1" $ENC "$3"
}

# ---------- Vídeo 1: «La canción floja» ----------
ov rec/a1-cabecera.mp4 ov/v1-hook.png seg/v1a.mp4 "trim=0:2.1,setpts=PTS-STARTPTS"
ov rec/a2-puntuar.mp4  ov/v1-paso1.png seg/v1b.mp4 "setpts=PTS/2.1"
ov rec/a3-sello.mp4    ov/v1-paso2.png seg/v1c.mp4 "trim=0:1.6,setpts=PTS-STARTPTS"
still rec/card-curva-papel.png 3.6 seg/v1d0.mp4 0.0009
ov seg/v1d0.mp4 ov/v1-paso3.png seg/v1d.mp4
still ov/fin.png 2.2 seg/v1e.mp4
printf "file 'v1a.mp4'\nfile 'v1b.mp4'\nfile 'v1c.mp4'\nfile 'v1d.mp4'\nfile 'v1e.mp4'\n" > seg/v1.txt
ffmpeg -loglevel error -y -f concat -safe 0 -i seg/v1.txt -c:v libx264 -preset slow -crf 30 -pix_fmt yuv420p -movflags +faststart -an out/v1.mp4

# ---------- Vídeo 3: «AUX Battle en 5 segundos» ----------
# El clip de juego dura ~32 s: se usan la portada del juego y dos tramos de rondas, acelerados
ov rec/x1-aux.mp4 ov/v3-hook.png seg/v3a.mp4 "trim=0:2.2,setpts=PTS-STARTPTS"
ov rec/x1-aux.mp4 ov/v3-mid.png  seg/v3b.mp4 "trim=2.2:13,setpts=(PTS-STARTPTS)/1.6"
ov rec/x1-aux.mp4 ov/v3-cta.png  seg/v3c.mp4 "trim=13:17,setpts=(PTS-STARTPTS)/1.3"
still ov/fin-aux.png 2.2 seg/v3d.mp4
printf "file 'v3a.mp4'\nfile 'v3b.mp4'\nfile 'v3c.mp4'\nfile 'v3d.mp4'\n" > seg/v3.txt
ffmpeg -loglevel error -y -f concat -safe 0 -i seg/v3.txt -c:v libx264 -preset slow -crf 30 -pix_fmt yuv420p -movflags +faststart -an out/v3.mp4

for f in out/*.mp4; do echo "$f $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")s $(du -k "$f" | cut -f1)KB"; done
