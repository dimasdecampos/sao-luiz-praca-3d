# Gera a capa/screenshot (1920x1080 e 1280x720 para o YouTube) a partir do jogo em ?filme: vista aérea da praça com a Matriz e os figurantes.
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from playwright.sync_api import sync_playwright

SAIDA = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parent / 'video'
SAIDA.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    nav = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--ignore-gpu-blocklist'])
    pg = nav.new_page(viewport={'width': 1920, 'height': 1080})
    pg.goto('http://localhost:8123/?filme')
    pg.wait_for_function('window.__filme', timeout=90000)
    pg.evaluate('''() => { const f = __filme, V = f.THREE.Vector3;
      f.livre = c => { c.position.set(-34, 30, 40); c.up.set(0, 1, 0); c.lookAt(new V(14, 2, 6)); };
      f.boneco = true; for (let i = 0; i < 40; i++) f.passo(1 / 30); }''')
    pg.screenshot(path=str(SAIDA / 'capa-bruta.png'))
    nav.close()

im = Image.open(SAIDA / 'capa-bruta.png').convert('RGB')
W, H = im.size
# faixa escura embaixo para o texto
sombra = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(sombra)
for i in range(int(H * .42)):
    d.line([(0, H - i), (W, H - i)], fill=(0, 0, 0, int(190 * (1 - i / (H * .42)) ** 1.6)))
im = Image.alpha_composite(im.convert('RGBA'), sombra)
fonte = lambda t, n: ImageFont.truetype(f'C:/Windows/Fonts/{t}', n)
g = ImageDraw.Draw(im)
g.text((90, H - 250), 'São Luiz do Paraitinga em 3D', font=fonte('segoeuib.ttf', 96), fill='white', stroke_width=3, stroke_fill=(0, 0, 0, 120))
g.text((94, H - 125), 'Passeie pela Praça Dr. Oswaldo Cruz  ·  3d.slparaitinga.com', font=fonte('segoeui.ttf', 48), fill=(255, 232, 160, 255))
im = im.convert('RGB')
im.save(SAIDA / 'capa-1920x1080.jpg', quality=92)
im.resize((1280, 720), Image.LANCZOS).save(SAIDA / 'capa-1280x720.jpg', quality=92)
print('capas em', SAIDA)
