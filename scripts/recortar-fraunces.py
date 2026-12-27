"""Recorta Fraunces a lo que Rela usa casi siempre: letras de Europa occidental y pesos 400-800.
Los ejes de tamaño óptico y SOFT se quedan enteros (la web usa los dos). Lo que falte lo pone el archivo completo:
app/styles/fonts.css declara antes ese archivo y el navegador solo lo baja si aparece uno de sus caracteres.

    python3 -m venv /tmp/v && /tmp/v/bin/pip install fonttools brotli
    /tmp/v/bin/python scripts/recortar-fraunces.py
"""
import hashlib, pathlib
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

FUENTES = pathlib.Path(__file__).parent.parent / "public" / "fonts"
LETRAS = [*range(0x20, 0x7F), *(c for c in range(0xC0, 0x100) if c != 0xD7), 0x131, 0x152, 0x153, 0x304, 0x308, 0x329]
SIGNOS = [ord(c) for c in "\u00a0¡¿«»·°ªº€£’‘“”„–—…•−"]
# × y las flechas ↑ ↓ entran si el original las tiene
SIGNOS += [0xD7, 0x2191, 0x2193]

entera = FUENTES / "Fraunces-latin-f5644c.woff2"
todos = set(TTFont(entera).getBestCmap())
f = instancer.instantiateVariableFont(TTFont(entera), {"wght": (400, 800)})
chars = sorted(set(LETRAS + SIGNOS) & set(f.getBestCmap()))
o = subset.Options(); o.layout_features = ["*"]; o.notdef_outline = True; o.name_IDs = ["*"]
s = subset.Subsetter(o); s.populate(unicodes=chars); s.subset(f)
f.flavor = "woff2"
f["head"].modified = f["head"].created  # el mismo archivo cada vez que se ejecuta
tmp = FUENTES / "tmp.woff2"; f.save(tmp, reorderTables=True)
fin = FUENTES / f"Fraunces-basica-{hashlib.sha1(tmp.read_bytes()).hexdigest()[:6]}.woff2"; tmp.rename(fin)
def tramos(cs):
    t = []
    for c in sorted(cs):
        if t and t[-1][1] == c - 1: t[-1][1] = c
        else: t.append([c, c])
    return ", ".join(f"U+{a:04X}" + (f"-{b:04X}" if b > a else "") for a, b in t)
print(fin.name, fin.stat().st_size)
print("básica:", tramos(chars))
print("entera, solo lo demás:", tramos(todos - set(chars)))
