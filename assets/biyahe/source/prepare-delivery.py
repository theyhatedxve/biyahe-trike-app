"""Verify the exported vector/raster assets and build the delivery previews.
Requires Pillow. Run after export-brand.cjs. Does not change the artwork.
"""
from pathlib import Path
import json
import xml.etree.ElementTree as ET
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
PREVIEW = ROOT / 'preview'
PREVIEW.mkdir(exist_ok=True)
manifest = json.loads((ROOT / 'manifest.json').read_text())
GREEN, DARK, AMBER, WHITE = '#0E7C66', '#095B4B', '#F59E0B', '#FFFFFF'
FONT = Path('C:/Windows/Fonts/segoeui.ttf')
BOLD = Path('C:/Windows/Fonts/segoeuib.ttf')

def font(size, bold=False):
    return ImageFont.truetype(str(BOLD if bold else FONT), size)

def put(canvas, filename, box):
    im = Image.open(ROOT / filename).convert('RGBA')
    im.thumbnail((box[2], box[3]), Image.Resampling.LANCZOS)
    canvas.alpha_composite(im, (box[0] + (box[2]-im.width)//2, box[1] + (box[3]-im.height)//2))

checks = []
for asset in manifest['assets']:
    vector = ET.parse(ROOT / asset['svg']).getroot()
    assert vector.attrib['viewBox'].startswith('0 0 ')
    assert not vector.findall('.//{http://www.w3.org/2000/svg}text'), asset['name']
    assert not vector.findall('.//{http://www.w3.org/2000/svg}image'), asset['name']
    im = Image.open(ROOT / asset['png']).convert('RGBA')
    assert im.size == (asset['width'], asset['height']), asset['name']
    amin, amax = im.getchannel('A').getextrema()
    assert amax == 255
    assert amin == (0 if asset['transparent'] else 255), asset['name']
    if asset['name'].endswith('-black') or asset['name'].endswith('-white'):
        expected = (0,0,0) if asset['name'].endswith('-black') else (255,255,255)
        assert all(p[:3] == expected for p in im.get_flattened_data() if p[3] > 0), asset['name']
    checks.append({'asset': asset['name'], 'dimensions': list(im.size), 'alpha_range':[amin,amax], 'result':'pass'})

icon = Image.open(ROOT / 'png/app-icon.png').convert('RGBA')
for size in [16,24,32,48,64,96]:
    for prefix in ['app-icon','symbol-color','notification-white']:
        small_file = Image.open(ROOT/'small'/f'{prefix}-{size}.png')
        assert small_file.size == (size,size)
assert icon.size == (1024,1024)
assert all(icon.getpixel(p) == (14,124,102,255) for p in [(0,0),(1023,0),(0,1023),(1023,1023)])
# Recover the actual symbol footprint from the solid app background.
pixels = icon.load()
xs, ys = [], []
for y in range(1024):
    for x in range(1024):
        if pixels[x,y][:3] != (14,124,102):
            xs.append(x); ys.append(y)
bounds = [min(xs),min(ys),max(xs)+1,max(ys)+1]
assert bounds[0] > 128 and bounds[1] > 128 and bounds[2] < 896 and bounds[3] < 896

# First preview deliberately presents the app icon and primary logo first.
hero = Image.new('RGBA',(1600,560),WHITE)
d = ImageDraw.Draw(hero)
d.text((68,35),'BIYAHE',font=font(20,True),fill=DARK)
d.text((68,66),'Philippine tricycle transport',font=font(18),fill=GREEN)
put(hero,'png/app-icon.png',(68,128,350,350))
put(hero,'png/logo-horizontal-color.png',(525,164,1010,285))
d.text((68,500),'APP ICON  /  1024 × 1024',font=font(16),fill=DARK)
d.text((570,465),'PRIMARY LOGO  /  VECTOR + TRANSPARENT PNG',font=font(16),fill=DARK)
hero.convert('RGB').save(PREVIEW/'01-app-icon-and-primary-logo.png')

sheet = Image.new('RGBA',(1600,1280),WHITE)
d = ImageDraw.Draw(sheet)
d.text((60,36),'One identity. Every everyday journey.',font=font(30,True),fill=DARK)
d.text((60,84),'Supporting lockups and single-color applications',font=font(20),fill=GREEN)
d.rectangle((60,145,770,665),fill='#F8FAFC')
put(sheet,'png/logo-stacked-color.png',(155,170,510,455))
d.text((82,628),'STACKED',font=font(16),fill=DARK)
d.rectangle((800,145,1540,430),fill='#F8FAFC')
put(sheet,'png/logo-descriptor-color.png',(820,168,700,215))
d.text((822,395),'WITH DESCRIPTOR',font=font(16),fill=DARK)
d.rectangle((800,455,1540,665),fill='#F8FAFC')
put(sheet,'png/symbol-color.png',(1070,450,210,190))
d.text((822,628),'STANDALONE SYMBOL',font=font(16),fill=DARK)
d.rectangle((60,695,770,925),fill='#FFFFFF',outline='#E2E8F0',width=2)
put(sheet,'png/logo-horizontal-black.png',(80,710,670,170))
d.text((82,885),'SOLID BLACK',font=font(16),fill='#000000')
d.rectangle((800,695,1540,925),fill='#000000')
put(sheet,'png/logo-horizontal-white.png',(820,710,700,170))
d.text((822,885),'SOLID WHITE',font=font(16),fill=WHITE)
d.rectangle((60,955,1540,1210),fill=DARK)
put(sheet,'png/logo-horizontal-on-dark.png',(300,970,1000,200))
d.text((82,1170),'DARK BACKGROUND',font=font(16),fill=WHITE)
sheet.convert('RGB').save(PREVIEW/'02-supporting-variants.png')

small = Image.new('RGBA',(1120,480),WHITE)
d = ImageDraw.Draw(small)
d.text((30,22),'Actual-size checks',font=font(24,True),fill=DARK)
d.text((30,64),'App icon',font=font(16),fill=DARK)
d.text((30,200),'Map symbol',font=font(16),fill=DARK)
d.rectangle((0,320,1120,480),fill=DARK)
d.text((30,340),'Notification',font=font(16),fill=WHITE)
for i,size in enumerate([16,24,32,48,64,96]):
    x=230+i*140
    d.text((x,64),str(size)+' px',font=font(15),fill=DARK)
    for prefix,y in [('app-icon',136),('symbol-color',260),('notification-white',408)]:
        im=Image.open(ROOT/'small'/f'{prefix}-{size}.png').convert('RGBA')
        small.alpha_composite(im,(x+(96-size)//2,y-size//2))
small.convert('RGB').save(PREVIEW/'03-small-size-check.png')

report={'result':'pass','production_asset_pairs':len(checks),'small_pngs':18,'icon_symbol_bounds':bounds,'checks':checks,'visual_review':'See preview/03-small-size-check.png; 16 px is a compact fallback, 24 px or larger is preferred for vehicle recognition.'}
(ROOT/'verification.json').write_text(json.dumps(report,indent=2)+'\n')

preferred=['app-icon','logo-horizontal-color','logo-stacked-color','logo-descriptor-color','symbol-color']
ordered=sorted(manifest['assets'],key=lambda a:preferred.index(a['name']) if a['name'] in preferred else len(preferred))
cards=[]
for a in ordered:
    dark=a['name'].endswith('-white') or a['name'].endswith('-on-dark')
    label=a['name'].replace('-',' ').capitalize()
    cards.append(f'<article><div class="art {"dark" if dark else ""}"><img src="{a["svg"]}" alt="{label}"></div><h2>{label}</h2><p>{a["width"]} × {a["height"]} PNG · {"transparent" if a["transparent"] else "solid background"}</p><a href="{a["svg"]}" download>Editable SVG</a> <a href="{a["png"]}" download>PNG</a></article>')
html='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Biyahe — Brand assets</title><style>
*{box-sizing:border-box}body{margin:0;background:#F8FAFC;color:#095B4B;font:16px/1.5 'Segoe UI',sans-serif}main{max-width:1240px;margin:auto;padding:40px 24px}h1{font-size:40px;margin:0}header{margin-bottom:32px}header p{max-width:760px}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:24px}article{background:white;border:1px solid #E2E8F0;padding:20px}h2{font-size:18px;margin:16px 0 4px}p{margin:6px 0 18px}.art{height:230px;display:flex;align-items:center;justify-content:center;background:white}.art.dark{background:#095B4B}.art img{max-width:100%;max-height:100%}a{color:#095B4B;text-underline-offset:4px;margin-right:16px}.chips{display:flex;flex-wrap:wrap;gap:12px}.chips span{border:1px solid #E2E8F0;padding:6px 12px}footer{margin-top:32px}</style><main><header><h1>Biyahe</h1><p>A Philippine motorized tricycle: covered passenger sidecar, exposed motorcycle, and a forward-raked canopy. Every production logo has outlined type and editable vector paths.</p><div class="chips"><span>Emerald #0E7C66</span><span>Deep emerald #095B4B</span><span>Amber #F59E0B</span><span>White #FFFFFF</span></div><p>Segoe UI Bold / Segoe UI Regular. App icon: 1024 × 1024, square and full bleed.</p><a href="README.md">Usage guide</a><a href="preview/03-small-size-check.png">Small-size proof</a><a href="small/">Small PNG exports</a></header><section>'''+''.join(cards)+'''</section><footer>Transparent white artwork is shown on emerald for visibility. The downloaded white SVG and PNG remain transparent.</footer></main></html>'''
(ROOT/'index.html').write_text(html,encoding='utf-8')
print(json.dumps({k:v for k,v in report.items() if k!='checks'},indent=2))
