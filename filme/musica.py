# Trilha original do vídeo, gerada por código (sem amostras nem músicas de terceiros): violão em arpejo e viola caipira
# em terças, em Sol maior, 96 bpm, no clima de interior. Uso: python filme/musica.py [segundos] [saida.wav]
import sys
import wave
from pathlib import Path

import numpy as np

SR = 44100
SEG = float(sys.argv[1]) if len(sys.argv) > 1 else 92
SAIDA = Path(sys.argv[2]) if len(sys.argv) > 2 else Path(__file__).parent / 'video' / 'trilha.wav'
BPM = 96
OITAVO = 60 / BPM / 2  # um oitavo de compasso, em segundos
COMPASSO = OITAVO * 8
rng = np.random.default_rng(7)


def freq(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def corda(midi, dur, brilho=.5, vida=.996):
    """Karplus-Strong: uma corda beliscada (ruído numa linha de atraso que vai perdendo agudos)."""
    n = int(SR / freq(midi))
    total = int(SR * dur)
    y = np.empty(total + n)
    bloco = rng.uniform(-1, 1, n)
    bloco = np.convolve(bloco, np.ones(3) / 3, 'same') if brilho < .5 else bloco  # corda mais abafada
    y[:n] = bloco
    for i in range(n, total + n, n):
        ant = y[i - n:i]
        y[i:i + n] = vida * .5 * (ant + np.concatenate(([ant[-1]], ant[:-1])))[: len(y[i:i + n])]
    s = y[n:n + total]
    s = s * np.minimum(1, np.arange(total) / (SR * .004))  # ataque sem estalo
    return s


mix = np.zeros(int(SR * (SEG + 4)))


def por(sinal, t, ganho, pan=0):
    i = max(0, int(t * SR))
    if i >= len(mix): return
    sinal = sinal[: len(mix) - i]
    mix[i:i + len(sinal)] += sinal * ganho


# acordes de Sol maior: baixo, e as notas do arpejo (midi)
ACORDES = {
    'G': [43, 50, 55, 59, 62, 67],
    'Em': [40, 47, 55, 59, 64, 67],
    'C': [48, 52, 55, 60, 64, 67],
    'D': [50, 57, 62, 66, 69, 74],
}
PROG = ['G', 'Em', 'C', 'D']
PADRAO = [0, 2, 3, 4, 3, 2, 4, 3]  # baixo e depois as cordas de cima, ida e volta

# viola: melodia em frases de 4 compassos (nota midi, oitavo em que começa, duração em oitavos)
FRASE_A = [[(71, 0, 2), (74, 2, 2), (79, 4, 2), (74, 6, 2)], [(76, 0, 2), (74, 2, 2), (71, 4, 2), (67, 6, 2)],
           [(76, 0, 2), (79, 2, 2), (76, 4, 2), (72, 6, 2)], [(74, 0, 2), (78, 2, 2), (81, 4, 2), (78, 6, 2)]]
FRASE_B = [[(79, 0, 2), (83, 2, 2), (81, 4, 2), (79, 6, 2)], [(76, 0, 2), (79, 2, 2), (83, 4, 2), (79, 6, 2)],
           [(76, 0, 3), (74, 3, 1), (72, 4, 2), (76, 6, 2)], [(69, 0, 2), (74, 2, 2), (78, 4, 2), (74, 6, 1), (78, 7, 1)]]
ESCALA = sorted({(7 + d + 12 * o) for o in range(2, 8) for d in (0, 2, 4, 5, 7, 9, 11)})


def terca_abaixo(m):
    i = min(range(len(ESCALA)), key=lambda k: abs(ESCALA[k] - m))
    return ESCALA[max(0, i - 2)]


compassos = int(SEG / COMPASSO) + 1
for c in range(compassos):
    t0 = c * COMPASSO
    acorde = ACORDES[PROG[c % 4]]
    # entra o violão sozinho, a viola a partir do 5º compasso, e o fim volta a ser só o violão
    fim_viola = compassos - 5
    for k, corda_i in enumerate(PADRAO):
        forte = 1.0 if k == 0 else .62 if k % 2 == 0 else .5
        por(corda(acorde[corda_i], 2.4, .5), t0 + k * OITAVO + rng.normal(0, .004), .5 * forte)
    if 4 <= c < fim_viola:
        frase = (FRASE_A if ((c - 4) // 4) % 2 == 0 else FRASE_B)[c % 4]
        for m, ini, dur in frase:
            t = t0 + ini * OITAVO
            for voz, ganho in ((m, .42), (terca_abaixo(m), .3)):  # a viola dobra em terças
                por(corda(voz, 2.2, .6, .9965), t + rng.normal(0, .006), ganho)

# último acorde: Sol aberto, rasgado devagar
t_fim = (compassos - 4) * COMPASSO
for k, m in enumerate(ACORDES['G']):
    por(corda(m, 5, .5, .9985), t_fim + k * .06, .45)

# reverb de salão: um rabo de ruído que decai (canais diferentes dão largura)
def reverb(x, seg=1.6, mistura=.28):
    n = int(SR * seg)
    ir = np.convolve(rng.normal(0, 1, n), np.ones(24) / 24, 'same') * np.exp(-np.arange(n) / (SR * seg / 5))  # rabo suave, sem chiado
    ir[:int(SR * .012)] = 0
    tam = 1 << (len(x) + n).bit_length()
    molhado = np.fft.irfft(np.fft.rfft(x, tam) * np.fft.rfft(ir, tam), tam)[: len(x)]
    molhado *= np.abs(x).max() / (np.abs(molhado).max() + 1e-9) * .5
    return x * (1 - mistura) + molhado * mistura * 2


def suavizar(x, k=3):  # tira o brilho de ruído das cordas (violão de nylon)
    return np.convolve(x, np.ones(k) / k, 'same')


mix = suavizar(suavizar(mix))
print('centroide seco: %d Hz' % ((np.abs(np.fft.rfft(mix[:SR * 20])) * np.fft.rfftfreq(SR * 20, 1 / SR)).sum() / np.abs(np.fft.rfft(mix[:SR * 20])).sum()))
esq, dir_ = reverb(mix, mistura=.18), reverb(mix, mistura=.18)
som = np.stack([esq, dir_], 1)[: int(SR * SEG)]
# entra e sai suave
fade_in, fade_out = int(SR * 1.5), int(SR * 4)
som[:fade_in] *= np.linspace(0, 1, fade_in)[:, None]
som[-fade_out:] *= np.linspace(1, 0, fade_out)[:, None]
som = som / np.abs(som).max() * .55  # bem abaixo do máximo: música de fundo, e o YouTube não corta
SAIDA.parent.mkdir(parents=True, exist_ok=True)
with wave.open(str(SAIDA), 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((som * 32767).astype('<i2').tobytes())
print('trilha:', SAIDA, f'{SEG:.0f} s, pico {np.abs(som).max():.2f}')
