# scripts/brand/build-rg-wordmark-font.py
# Builds the Rental Garage logo fonts (src/app/fonts/rg-wordmark-{400,600}.woff2) from
# Outfit (OFL 1.1): fixed weights, only the letters of "RentalGarage", renamed
# "Rental Garage Wordmark". In the 400 weight the R's upright stick (its own contour,
# full height at the far left) is deleted and the letter moved left to close the gap,
# like the official logo.
#
# Run it in a throwaway folder, never in the repo:
#   python3 -m venv fv && fv/bin/pip install fonttools brotli
#   curl -sL -o Outfit.ttf "https://github.com/google/fonts/raw/main/ofl/outfit/Outfit%5Bwght%5D.ttf"
#   fv/bin/python build-rg-wordmark-font.py 400 600   # writes rg-a.woff2 (400) and rg-b.woff2 (600)
import sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.subset import Subsetter, Options
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.transformPen import TransformPen
TEXT="RentalGarage"
def contours(rec):
    cur=[]
    for op,a in rec.value:
        cur.append((op,a))
        if op in('closePath','endPath'): yield cur; cur=[]
def build(w, out, cut_r=False):
    f=instantiateVariableFont(TTFont('Outfit.ttf'),{'wght':w})
    o=Options(); o.flavor='woff2'; o.layout_features=['kern']; o.name_IDs=['*']; o.notdef_outline=True
    s=Subsetter(o); s.populate(text=TEXT); s.subset(f)
    if cut_r:
        glyf=f['glyf']; rec=RecordingPen(); f.getGlyphSet()['R'].draw(rec)
        cs=list(contours(rec)); bx=lambda c:[p[0] for _,a in c for p in a]
        stem=min(cs,key=lambda c:min(bx(c)))
        keep=[c for c in cs if c is not stem]
        lsb=min(bx(stem)); shift=min(min(bx(c)) for c in keep)-lsb
        tp=TTGlyphPen(None); pen=TransformPen(tp,(1,0,0,1,-shift,0))
        for c in keep:
            for op,a in c: getattr(pen,op)(*a)
        g=tp.glyph(); glyf['R']=g; g.recalcBounds(glyf)
        adv,_=f['hmtx']['R']; f['hmtx']['R']=(round(adv-shift), g.xMin)
        print('weight',w,'stick removed, moved left',shift)
    fam='Rental Garage Wordmark'; sub={400:'Regular',600:'SemiBold'}[w]
    nm=f['name']
    for i in (16,17,21,22,25): nm.removeNames(nameID=i)
    nm.setName(fam,1,3,1,0x409); nm.setName(sub,2,3,1,0x409); nm.setName(f'{fam} {sub}',4,3,1,0x409)
    nm.setName(f'RentalGarageWordmark-{sub}',6,3,1,0x409)
    nm.setName(f'{fam} {sub}; modified from Outfit (OFL 1.1)',3,3,1,0x409)
    f.save(out); print(out)
build(int(sys.argv[1]),'rg-a.woff2',cut_r=True)
build(int(sys.argv[2]),'rg-b.woff2')
