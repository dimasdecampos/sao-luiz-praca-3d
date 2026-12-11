# Grava o vídeo da praça (roteiro.js) quadro a quadro: sem depender da velocidade do computador, sai sempre a 30 quadros por segundo.
# Uso: python servidor.py (na pasta do jogo, em outro terminal) e depois: python filme/gravar.py [largura altura] [saida.mp4]
import shutil, subprocess, sys, tempfile
from pathlib import Path
import imageio_ffmpeg
from playwright.sync_api import sync_playwright

AQUI = Path(__file__).parent
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (1920, 1080)
SAIDA = Path(sys.argv[3]) if len(sys.argv) > 3 else AQUI / 'video' / 'passeio-praca.mp4'
FPS = 30
SAIDA.parent.mkdir(parents=True, exist_ok=True)
quadros = Path(tempfile.mkdtemp(prefix='quadros-'))

with sync_playwright() as p:
    nav = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--ignore-gpu-blocklist'])
    pg = nav.new_page(viewport={'width': W, 'height': H})
    pg.on('pageerror', lambda e: print('ERRO na página:', e))
    pg.goto('http://localhost:8123/?filme')
    pg.wait_for_function('window.__filme', timeout=90000)
    pg.add_script_tag(path=str(AQUI / 'roteiro.js'))
    n = 0
    while True:
        fim = pg.evaluate(f'__roteiro.frame(1/{FPS})')
        pg.screenshot(path=str(quadros / f'{n:05d}.jpg'), type='jpeg', quality=93)
        n += 1
        if n % 150 == 0: print(f'{n / FPS:.0f} s gravados', flush=True)
        if fim: break
    pg_travadas = pg.evaluate('__filme.figs.travadas')
    nav.close()

subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-y', '-framerate', str(FPS), '-i', str(quadros / '%05d.jpg'), '-c:v', 'libx264', '-preset', 'medium', '-crf', '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(SAIDA)], check=True, capture_output=True)
shutil.rmtree(quadros, ignore_errors=True)
print('travadas:', pg_travadas, '| pronto:', SAIDA, f'({n} quadros, {n / FPS:.0f} s)')
