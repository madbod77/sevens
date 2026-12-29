"""The word "Sevens" as outlines of the site's own font (wdth 116, wght 580, tracking -.06em) -> src/letters.js"""
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont as inst
from fontTools.pens.svgPathPen import SVGPathPen
import json
f = TTFont('site/assets/fonts/sevens-sans.woff2'); print({a.axisTag: (a.minValue, a.maxValue) for a in f['fvar'].axes}); f = inst(f, {a.axisTag: {'wght': 580, 'wdth': 116}.get(a.axisTag, a.defaultValue) for a in f['fvar'].axes})
u = f['head'].unitsPerEm; cm = f.getBestCmap(); gs = f.getGlyphSet(); x = 0; out = []
kern = {}
try:
    for lk in f['GPOS'].table.LookupList.Lookup:
        for st in lk.SubTable:
            st = getattr(st, 'ExtSubTable', st)
            if st.LookupType != 2: continue
            for a, b in zip('Seven', 'evens'):
                A, B = cm[ord(a)], cm[ord(b)]
                if (a, b) in kern or A not in st.Coverage.glyphs: continue
                if st.Format == 1: v = next((r.Value1.XAdvance for r in st.PairSet[st.Coverage.glyphs.index(A)].PairValueRecord if r.SecondGlyph == B and r.Value1), None)
                else: v = getattr(st.Class1Record[st.ClassDef1.classDefs.get(A, 0)].Class2Record[st.ClassDef2.classDefs.get(B, 0)].Value1, 'XAdvance', 0)
                if v is not None: kern[(a, b)] = v or 0
except Exception as e: print('kern', e)
t = 'Sevens'
for i, c in enumerate(t):
    p = SVGPathPen(gs, lambda v: f'{v/u:.4f}'.rstrip('0').rstrip('.')); gs[cm[ord(c)]].draw(p); out.append({'x': round(x/u, 4), 'd': p.getCommands()}); x += gs[cm[ord(c)]].width - .06*u + (kern.get((c, t[i+1]), 0) if i < 5 else 0)
open('src/letters.js', 'w').write('// outlines of the word in Sevens Sans (OFL), 1 = one em, baseline at 0, y up. Made by tools/letters.py\nexport const WORD = ' + json.dumps(out) + ';\nexport const WIDTH = ' + str(round((x + .06*u)/u, 4)) + ';\n'); print(kern, 'width', x/u, 'cap', f['OS/2'].sCapHeight/u, f['hhea'].ascent/u, f['hhea'].descent/u)
