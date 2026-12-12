# Vídeo 2: la tarjeta «nota de cada canción» se destapa fila a fila (formato debate)
import os
from PIL import Image, ImageDraw
FPS = 30
out = 'v2frames'
os.makedirs(out, exist_ok=True)
card = Image.open('rec/card-lista-oscuro.png').convert('RGBA')
hook = Image.open('ov/v2-hook.png').convert('RGBA')
cta = Image.open('ov/v2-cta.png').convert('RGBA')
fin = Image.open('ov/fin.png').convert('RGBA')
BG = (18, 16, 22, 255)
TOP, ROW, N = 560, 72, 15
WORST = 7  # fila 8 (índice 7)

frames = []
def add(img, secs):
    for _ in range(int(round(secs * FPS))):
        frames.append(img)

def masked(k, extra=None):
    im = card.copy()
    d = ImageDraw.Draw(im)
    if k < N:
        d.rectangle([60, TOP + k * ROW, 1020, TOP + N * ROW + 10], fill=BG)
    if extra:
        im.alpha_composite(extra)
    return im

# 0-2,2 s: cabecera + gancho
add(masked(0, hook), 2.2)
# destape fila a fila; pausa larga en la peor
for k in range(1, N + 1):
    secs = 0.32
    if k == WORST + 1:
        secs = 1.1
    add(masked(k), secs)
# zoom suave sobre la fila peor (1,2 s)
full = masked(N)
for i in range(int(1.2 * FPS)):
    z = 1 + 0.18 * (i / (1.2 * FPS))
    w, h = int(1080 / z), int(1920 / z)
    cx, cy = 540, TOP + WORST * ROW + ROW // 2
    x0 = max(0, min(1080 - w, cx - w // 2)); y0 = max(0, min(1920 - h, cy - h // 2))
    frames.append(full.crop((x0, y0, x0 + w, y0 + h)).resize((1080, 1920), Image.LANCZOS))
# pregunta al público
add(masked(N, cta), 2.4)
add(fin, 2.0)

for i, f in enumerate(frames):
    f.convert('RGB').save(f'{out}/f{i:05d}.jpg', quality=88)
print(len(frames), 'frames', len(frames) / FPS, 's')
