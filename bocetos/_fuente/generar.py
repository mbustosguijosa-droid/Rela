#!/usr/bin/env python3
"""Genera bocetos/<carpeta>/boceto.html a partir de _fuente/<carpeta>.html, incrustando el kit (CSS, JS y fuentes en base64).
Uso: python3 bocetos/_fuente/generar.py   (desde la raíz del repo)"""
import base64, pathlib, re
R = pathlib.Path(__file__).resolve().parents[2]; F = R / "bocetos/_fuente"
def b64(n): return base64.b64encode((R / "public/fonts" / n).read_bytes()).decode()
fonts = "".join(f"@font-face{{font-family:'{fam}';font-weight:{w};font-style:normal;font-display:block;src:url(data:font/woff2;base64,{b64(n)}) format('woff2')}}" for fam, w, n in [("Fraunces", "100 900", "Fraunces-latin-f5644c.woff2"), ("Figtree", "300 900", "Figtree-latin-dab710.woff2"), ("DM Mono", "400 500", "DMMono-latin-6d9330.woff2")])
css = fonts + (F / "base.css").read_text(); js = (F / "base.js").read_text()
LOGO = '<svg viewBox="0 0 34 34" width="22" height="22" aria-hidden="true"><path d="M21.6 4.2c0 4.6 7.2 6.1 7.2 12.2 0 1.6-.5 3-1.3 4.1" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M21.6 23.4V4.2" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="13.6" cy="23.4" r="8.4" fill="#ff6a3d" stroke="currentColor" stroke-width="2.2"/><circle cx="13.6" cy="23.4" r="2.6" fill="currentColor"/></svg>'
def tabs(n):
    names = ["Inicio", "Buscar", "Jugar", "Amigos", "Perfil"]
    return '<nav class="tabs">' + "".join(f'<span class="{"on" if i == int(n) else ""}"><i></i>{x}</span>' for i, x in enumerate(names)) + "</nav>"
def curve(vals):
    v = [float(x) for x in vals.split(",")]
    return '<div class="curve" aria-hidden="true">' + "".join(f'<i class="{"h" if x >= 8 else "l" if x < 6 else ""}" style="height:{x*10:.0f}%"></i>' for x in v) + "</div>"
def head(args):
    n, name, one, imp, eff, *var = [a.strip() for a in args.split("|")]
    vs = ""
    if var and var[0]:
        a, b = var[0].split("/")
        vs = f'<span class="seg" role="group" aria-label="Variante"><button type="button" data-set-v="A">A · {a}</button><button type="button" data-set-v="B">B · {b}</button></span>'
    return (f'<header class="bk-head"><a class="back" href="../index.html">← Todos los bocetos</a><div><span class="kicker">Boceto {n}</span></div><h1>{name}</h1><p>{one}</p>'
            f'<div class="bk-meta"><span class="tag">Impacto {imp}/5</span><span class="tag">Esfuerzo {eff}</span><a class="tag" href="idea.md">idea.md</a></div>'
            f'<div class="bk-bar">{vs}<span class="seg" role="group" aria-label="Tema"><button type="button" data-set-t="papel">Papel</button><button type="button" data-set-t="noche">Noche</button></span></div></header>')
def macros(t):
    t = t.replace("{{LOGO}}", LOGO).replace("{{SB}}", '<div class="sb"><span>9:41</span><span>▮▮▮</span></div>')
    t = re.sub(r"\{\{TABS:(\d)\}\}", lambda m: tabs(m.group(1)), t)
    t = re.sub(r"\{\{CURVE:([\d.,]+)\}\}", lambda m: curve(m.group(1)), t)
    t = re.sub(r"\{\{HEAD:(.+?)\}\}", lambda m: head(m.group(1)), t, flags=re.S)
    return t
for src in sorted(F.glob("[0-9]*.html")):
    body = macros(src.read_text()); m = re.search(r"<!--\s*titulo:\s*(.+?)\s*-->", body); title = m.group(1) if m else src.stem
    out = R / "bocetos" / src.stem; out.mkdir(exist_ok=True)
    (out / "boceto.html").write_text(f'<!doctype html>\n<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title}</title><style>{css}</style></head>\n<body>\n{body}\n<script>{js}</script></body></html>\n')
    print("ok", out.name)

# Galería: bocetos/index.html
ITEMS = [
    ("01-tarjeta-debate", "Tarjeta de debate", "Story con tu curva y tu peor canción marcada: «¿Me equivoco?».", 5, "S-M", "Curva protagonista / Juicio a la peor"),
    ("02-vuelta-dia-siguiente", "La vuelta del día siguiente", "Al terminar un disco, el de mañana te espera; el domingo, tu semana en una tarjeta.", 5, "M", "Disco del día / Para mañana"),
    ("03-perfil-oido", "Perfil «Tu oído»", "El perfil abre con tu etiqueta de oyente, top 4 y cómo puntúas.", 5, "M", "Carné de socio / Portada de fanzine"),
    ("04-resumen-2026", "Mi 2026 en Rela", "Tu año en discos, con tu peor canción del año, para compartir.", 5, "L", "Tarjetas sueltas / Póster largo"),
    ("05-aux-battle-reto", "Reto de AUX Battle", "Tu resultado se convierte en un reto que tu amigo juega sin cuenta.", 4, "M", "Uno contra uno / Clasificación del día"),
    ("06-formatos-tiktok", "Formatos para TikTok", "Fondos para grabarse encima: tracklist con hueco, tier list y carrusel.", 4, "M", "Solo imágenes / Vídeo de 15 s"),
    ("07-opinion-impopular", "Opinión impopular", "Tras puntuar, la media de Rela por canción y tu nota a contracorriente.", 4, "M", ""),
    ("08-reto-disco", "Reto del disco", "Retas a un amigo a puntuar un disco: curvas superpuestas y % de sintonía.", 4, "M-L", "Uno contra uno / Disco del club"),
    ("09-listas", "Listas", "Tus discos ordenados, con plantillas que se rellenan solas y tarjeta en cuadrícula.", 4, "L", "Listas libres / Plantillas guiadas"),
    ("10-diario-cola", "Diario y «Por escuchar»", "Lista «Por escuchar», aviso de estrenos el viernes y un diario por meses.", 3, "M", "Lista privada / Lista pública"),
]
cards = []
for slug, name, one, imp, eff, var in ITEMS:
    n = int(slug[:2]); shot = "miniatura.png"
    dots = "".join(f'<i class="{"on" if i < imp else ""}"></i>' for i in range(5))
    cards.append(f'<a class="g-card" href="{slug}/boceto.html"><span class="g-n">{n:02d}</span><img src="{slug}/{shot}" alt="Captura del boceto {n}: {name}" loading="lazy" width="660" height="335"><div class="g-txt"><h2>{name}</h2><p>{one}</p>'
                 f'<div class="g-meta"><span class="g-imp" aria-label="Impacto {imp} de 5">Impacto <b>{dots}</b></span><span class="tag">Esfuerzo {eff}</span>{f"<span class=tag>A/B</span>" if var else ""}</div>'
                 f'{f"<p class=g-var>{var}</p>" if var else ""}</div></a>')
gcss = """.g-grid{max-width:1240px;margin:0 auto;padding:8px 16px 56px;display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:24px}
.g-card{position:relative;display:grid;grid-template-rows:auto 1fr;background:var(--surface);border:2px solid var(--fg);box-shadow:5px 5px 0 var(--sh);text-decoration:none;color:inherit;transition:transform .15s,box-shadow .15s}
.g-card:hover,.g-card:focus-visible{transform:translate(-2px,-2px);box-shadow:7px 7px 0 var(--sh)}.g-card:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
.g-card img{width:100%;height:auto;aspect-ratio:660/335;object-fit:cover;border-bottom:2px solid var(--fg);display:block;background:var(--surface-2)}
.g-n{position:absolute;top:-12px;left:-10px;font:800 22px/1 var(--f-d);background:var(--accent);border:2px solid var(--fg);padding:6px 9px;z-index:1}
.g-txt{padding:14px;display:grid;gap:8px;align-content:start}.g-txt h2{font-size:22px;margin:0}.g-txt p{margin:0;font-size:14px}
.g-meta{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.g-imp{font:500 12px var(--f-m);text-transform:uppercase;letter-spacing:.06em;display:inline-flex;gap:6px;align-items:center}
.g-imp b{display:inline-flex;gap:3px}.g-imp i{width:10px;height:10px;border:2px solid var(--fg);display:inline-block}.g-imp i.on{background:var(--accent)}
.g-var{font:500 12px var(--f-m)!important;color:var(--muted)}"""
head = ('<header class="bk-head"><div><span class="kicker">Rela · noche del 12 de diciembre</span></div><h1>Bocetos de ideas grandes</h1>'
        '<p>Diez ideas que no se han tocado en la app: cada una con su recorrido de pantallas, variantes A/B cuando hay dos buenas maneras, y un <span class="mono">idea.md</span> con problema, competencia, cambios, esfuerzo y riesgos. Nada de esto está implementado.</p>'
        '<div class="bk-bar"><span class="seg" role="group" aria-label="Tema"><button type="button" data-set-t="papel">Papel</button><button type="button" data-set-t="noche">Noche</button></span></div></header>')
(R / "bocetos/index.html").write_text(f'<!doctype html>\n<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bocetos de Rela</title><style>{css}{gcss}</style></head>\n<body>\n{head}\n<main class="g-grid">{"".join(cards)}</main>\n<script>{js}</script></body></html>\n')
print("ok index.html")
