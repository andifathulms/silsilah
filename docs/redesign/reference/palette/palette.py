"""Silsilah 'Buku Terang' palette: every text/background and graphic/canvas pair, WCAG 2.x.
Run: python3 -I palette.py [--md]   (exit 1 if any pair fails)"""
import sys, json
def lum(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    c=[x/12.92 if x<=0.04045 else ((x+0.055)/1.055)**2.4 for x in c]
    return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]
def cr(a,b):
    la,lb=lum(a),lum(b); hi,lo=max(la,lb),min(la,lb); return (hi+0.05)/(lo+0.05)
T={
'light':{
 'bg':'#EDF1E7','surface':'#FCFDF9','surface-2':'#E3E8DC','deceased-fill':'#E3E8DC',
 'border':'#D3D9CC','border-control':'#717A6E','line':'#56635A','frame-deceased':'#6A7367',
 'ink':'#14201A','ink-soft':'#34433A','muted':'#535E56','placeholder':'#5E685F',
 'accent':'#175A3E','accent-hover':'#0F4A32','on-accent':'#FFFFFF','accent-tint':'#DCEDE1',
 'link':'#17664A','focus':'#17664A','path':'#175A3E','selected-edge':'#175A3E',
 'deep':'#123F2C','on-deep':'#F1F5EF','on-deep-soft':'#C6D8CB','leaf':'#2E9150',
 'danger':'#A12E1E','danger-tint':'#FBE9E4','danger-edge':'#C2412B',
 'pending':'#8A5200','pending-tint':'#FCEFD8','pending-edge':'#A86800',
 'success':'#3B6420','success-tint':'#E6EFDA','success-edge':'#5F7F43',
 'info':'#24598A','info-tint':'#E3EDF6','info-edge':'#4F7799',
 'male-tint':'#DCE9EA','male-edge':'#2C5B62','female-tint':'#F6E4DC','female-edge':'#8A4330','none-tint':'#E8EAE3','none-edge':'#535E56',
 'chip-bg':'#FCFDF9','toast-bg':'#14201A','toast-ink':'#FFFFFF','toast-ok':'#7FD0A0','toast-err':'#F08A70',
 'paper':'#FFFFFF','paper-ink':'#14201A','paper-ink-muted':'#535E56','paper-line':'#56635A',  # print: fixed light values (.poster-sheet), same in both themes
},
'dark':{
 'bg':'#0F1511','surface':'#162019','surface-2':'#1E2A22','deceased-fill':'#1E2A22',
 'border':'#2B372E','border-control':'#7B887D','line':'#8C998F','frame-deceased':'#86938A',
 'ink':'#ECF1EC','ink-soft':'#C5CFC6','muted':'#9DA99F','placeholder':'#97A399',
 'accent':'#2B8457','accent-hover':'#1F6E47','on-accent':'#FFFFFF','accent-tint':'#1B3324',
 'link':'#7FD0A0','focus':'#7FD0A0','path':'#62C281','selected-edge':'#62C281',
 'deep':'#123F2C','on-deep':'#F1F5EF','on-deep-soft':'#C6D8CB','leaf':'#62C281',
 'danger':'#F29A86','danger-tint':'#3A1D17','danger-edge':'#E0806A',
 'pending':'#F2BE68','pending-tint':'#36290F','pending-edge':'#D99A30',
 'success':'#AFCB8E','success-tint':'#22301A','success-edge':'#86A566',
 'info':'#93C1EC','info-tint':'#17283A','info-edge':'#6E9CC6',
 'male-tint':'#1E3337','male-edge':'#A6D3DA','female-tint':'#3A2620','female-edge':'#F0B9A4','none-tint':'#242B26','none-edge':'#B4BDB5',
 'chip-bg':'#162019','toast-bg':'#ECF1EC','toast-ink':'#14201A','toast-ok':'#1F6A3A','toast-err':'#B0412A',
 'paper':'#FFFFFF','paper-ink':'#14201A','paper-ink-muted':'#535E56','paper-line':'#56635A',  # print: fixed light values (.poster-sheet), same in both themes
}}
# (fg, bg, min, kind, where)
P=[]
txt=lambda f,b,w: P.append((f,b,4.5,'text',w))
gfx=lambda f,b,w,m=3.0: P.append((f,b,m,'graphic',w))
for f in ['ink','ink-soft','muted']:
    for b in ['bg','surface','surface-2','accent-tint']: txt(f,b,f'{f} text')
txt('placeholder','surface','input placeholder')
txt('ink','deceased-fill','deceased name'); txt('ink-soft','deceased-fill','deceased years')
txt('ink','pending-tint','pending ghost name'); txt('ink','chip-bg','fold pill / overview label text'); txt('ink-soft','chip-bg','line chip text')
for b in ['bg','surface','surface-2','accent-tint']: txt('link',b,'link')
txt('on-accent','accent','filled button'); txt('on-accent','accent-hover','filled button hover')
txt('on-deep','deep','cover title/text'); txt('on-deep-soft','deep','cover secondary'); txt('deep','on-deep','light CTA on deep')
for s in ['danger','pending','success','info']:
    txt(s,f'{s}-tint',f'{s} text on tint'); txt(s,'bg',f'{s} text on bg'); txt(s,'surface',f'{s} text on surface')
    gfx(f'{s}-edge','bg',f'{s} border/icon on bg'); gfx(f'{s}-edge',f'{s}-tint',f'{s} border on tint')
for g in ['male','female','none']:
    txt(f'{g}-edge',f'{g}-tint',f'{g} initials on tint (panel)')
    gfx(f'{g}-edge','surface',f'{g} glyph edge on living card'); gfx(f'{g}-edge','deceased-fill',f'{g} glyph edge on deceased card')
txt('toast-ink','toast-bg','toast text'); gfx('toast-ok','toast-bg','toast success icon'); gfx('toast-err','toast-bg','toast error icon')
for b in ['bg','surface','surface-2']: gfx('border-control',b,'control border')
gfx('border-control','deceased-fill','node edge vs deceased fill')
gfx('border-control','bg','living node edge vs canvas')
gfx('line','bg','descent/couple line vs canvas',4.5)
gfx('frame-deceased','bg','deceased outer frame vs canvas'); gfx('frame-deceased','deceased-fill','deceased inner frame vs fill')
gfx('path','bg','highlighted path vs canvas'); gfx('selected-edge','bg','selected edge vs canvas'); gfx('selected-edge','accent-tint','selected edge vs its fill')
gfx('pending-edge','bg','pending line vs canvas'); gfx('border-control','bg','placeholder dash vs canvas')
for b in ['bg','surface','surface-2','accent-tint']: gfx('focus',b,'focus ring')
gfx('accent','bg','filled button vs page'); gfx('accent','surface','filled button vs surface')
gfx('leaf','bg','mark leaf vs page')
# print poster (.poster-sheet, color-scheme light): fixed values, identical in both themes
txt('paper-ink','paper','poster name/text'); txt('paper-ink-muted','paper','poster years/meta'); gfx('paper-line','paper','poster tree line vs paper',4.5)
def run(md=False):
    bad=0; rows=[]
    for th,t in T.items():
        for f,b,m,k,w in P:
            r=cr(t[f],t[b]); ok=r>=m; bad+=not ok
            rows.append((th,w,f,t[f],b,t[b],r,m,ok))
    if md:
        print('| Theme | Pair | Foreground | Background | Ratio | Needs |'); print('|---|---|---|---|---|---|')
        for th,w,f,fv,b,bv,r,m,ok in rows: print(f"| {th} | {w} | `--{f}` {fv} | `--{b}` {bv} | {r:.2f} | {m}{'' if ok else ' FAIL'} |")
    else:
        for row in rows:
            if not row[-1]: print('FAIL',row)
    print(f'{len(rows)} pairs, {bad} failures', file=sys.stderr); return bad
if __name__=='__main__':
    if '--json' in sys.argv: print(json.dumps(T,indent=1)); sys.exit(0)
    sys.exit(1 if run('--md' in sys.argv) else 0)
