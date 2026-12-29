// Um vídeo do próprio aparelho no telão do coreto. O arquivo não sai do celular nem do computador. Assistindo, o próprio vídeo aparece pelo buraco do telão
// (projetor.js), na definição em que foi gravado. Para a foto, as lentes curvas e o vídeo da praça (video.js), ele é copiado num quadro, que vira a imagem do
// telão: como a página enxerga essa imagem (a do YouTube, não), ela sai com som e sem pedir autorização.
import { CanvasTexture, MeshBasicMaterial, SRGBColorSpace } from 'three';

const LEITOR = './lib/mediabunny-1.66.8-leitor.js'; // abre o arquivo quadro a quadro; só é baixado na hora de gerar o vídeo da praça
const FOLGA = .25; // segundos de diferença que contam como pulo, e não como o tremor normal do relógio

// o quadro do telão: o vídeo inteiro, com tarjas pretas se ele não for deitado
function quadro(l, a) {
  const c = document.createElement('canvas'); c.width = l; c.height = a; const g = c.getContext('2d', { alpha: false }), mapa = new CanvasTexture(c); mapa.colorSpace = SRGBColorSpace; mapa.anisotropy = 4;
  const material = new MeshBasicMaterial({ map: mapa, toneMapped: false, fog: false });
  return { material, por(desenhar) { g.fillStyle = '#000'; g.fillRect(0, 0, l, a); desenhar(g); mapa.needsUpdate = true; }, fechar() { mapa.dispose(); material.dispose(); } };
}

// o tamanho do quadro, sempre 16:9: o do próprio vídeo, entre HD e Full HD
const medida = (l, a) => { const alto = Math.round(Math.min(1080, Math.max(720, a, l * 9 / 16)) / 2) * 2; return [Math.round(alto * 16 / 9), alto]; };

// ---------- tocando na praça. Promessa do tocador; dá erro se o navegador não abre o arquivo ----------
export async function abrirVideo(arquivo) {
  const url = URL.createObjectURL(arquivo), v = document.createElement('video'); let q = null, L = 0, A = 0, novo = true, fechado = false, parado = false, visto = -1;
  Object.assign(v, { loop: true, playsInline: true, preload: 'auto', disablePictureInPicture: true, disableRemotePlayback: true, src: url });
  const fechar = () => { if (fechado) return; fechado = true; v.pause(); v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); q?.fechar(); };
  const quando = (evento, ms) => new Promise((ok, falhou) => { v.addEventListener(evento, ok, { once: true }); v.addEventListener('error', falhou, { once: true }); setTimeout(falhou, ms, new Error('demorou')); });
  try {
    await quando('loadedmetadata', 20000); if (!v.videoWidth) throw new Error('sem imagem'); // só o som, ou um formato que ele não conhece
    if (!Number.isFinite(v.duration)) { const soube = quando('durationchange', 5000); v.currentTime = 1e9; await soube; v.currentTime = 0; } // gravação de tela em WebM: só se sabe o tamanho indo ao fim
    if (v.readyState < 2) await quando('loadeddata', 2500).catch(() => {}); // o telão só troca com a primeira imagem pronta (o iPhone só a traz ao tocar: não espera para sempre)
  } catch (x) { fechar(); throw x; }
  if (v.requestVideoFrameCallback) { const chegou = () => { novo = true; if (!fechado) v.requestVideoFrameCallback(chegou); }; v.requestVideoFrameCallback(chegou); }
  // a cópia do que está passando; o quadro só é feito se alguém precisar dele
  function copiar(ja) {
    if (!q) { [L, A] = medida(v.videoWidth, v.videoHeight); q = quadro(L, A); }
    if (fechado || v.readyState < 2 || !(ja || (v.requestVideoFrameCallback ? novo || visto < 0 : v.currentTime !== visto))) return; novo = false; visto = v.currentTime;
    const k = Math.min(L / v.videoWidth, A / v.videoHeight), l = v.videoWidth * k, a = v.videoHeight * k; q.por(g => g.drawImage(v, (L - l) / 2, (A - a) / 2, l, a));
  }
  return {
    arquivo, tela: v, dura: v.duration, fechar,
    get fechado() { return fechado; }, get segundo() { return v.currentTime; }, get mudo() { return v.muted; },
    get parado() { return parado; }, set parado(sim) { parado = sim; }, // a pessoa pausou
    get tocando() { return !v.paused && !v.seeking && v.readyState > 2; },
    ir(s) { v.currentTime = Math.min(v.duration - .05, Math.max(0, s)); },
    // toca ou para; barrado: o navegador só deixa tocar mudo
    tocar(sim, barrado) { sim &&= !parado; if (fechado || sim !== v.paused) return; if (sim) v.play().catch(x => { if (x.name === 'NotAllowedError') barrado(); }); else v.pause(); },
    som(mudo, volume) { v.muted = mudo; v.volume = volume; },
    copia() { copiar(true); return q.material; }, // o que está passando neste instante
    acompanhar() { copiar(false); return q.material; }, // a cada quadro: só copia se o vídeo andou
    // a janela de escolher o trecho (video.js): outro tocador, com o mesmo arquivo, dentro do elemento lugar
    previa(lugar) {
      const p = document.createElement('video'); Object.assign(p, { playsInline: true, autoplay: true, volume: .7, src: url }); lugar.append(p);
      return { ir(s) { p.currentTime = s; }, tocar(sim) { if (sim) p.play().catch(() => {}); else p.pause(); }, fechar() { p.pause(); p.removeAttribute('src'); p.load(); p.remove(); }, get segundo() { return p.paused || p.seeking ? null : p.currentTime; }, dura: v.duration };
    },
  };
}

// ---------- que parte do vídeo aparece em cada instante da filmagem: [{ s0, s1: segundos da filmagem; v0: segundo do vídeo em s0; toca: false se estava parado }] ----------
// notas: [{ s, v, toca }], uma por quadro filmado; v null: outra coisa no telão
export function emTrechos(notas) {
  const r = []; let u = null;
  for (const { s, v, toca } of notas) {
    if (v === null) { u = null; continue; }
    if (u && u.toca === toca && Math.abs(v - u.v0 - (toca ? s - u.s0 : 0)) < FOLGA) { u.s1 = s; continue; }
    if (u) u.s1 = s; r.push(u = { s0: s, s1: s, v0: v, toca });
  }
  return r;
}
// sem filmagem (tour e cenas guardadas): do segundo escolhido em diante, dando a volta se o vídeo for mais curto
export function emVoltas(desde, quanto, dura) {
  const r = []; for (let s = 0, v = desde; s < quanto; v = 0) { const ate = Math.min(quanto, s + Math.max(.1, dura - v)); r.push({ s0: s, s1: ate, v0: v, toca: true }); s = ate; } return r;
}

// ---------- montando o vídeo da praça: { material, em(s): põe a imagem do segundo s da filmagem, som, fechar } ----------
export async function lerVideo(arquivo, trechos, quanto, respirar, parou) {
  const { Input, BlobSource, MP4, QTFF, WEBM, MATROSKA, VideoSampleSink, AudioBufferSink } = await import(LEITOR);
  const entrada = new Input({ source: new BlobSource(arquivo), formats: [MP4, QTFF, WEBM, MATROSKA] }); let q = null, fita = null, atual = null, prox = null, antes = 0;
  const largar = () => { atual?.close(); prox?.close(); atual = prox = null; const f = fita; fita = null; return f?.return().catch(() => {}); };
  const fechar = () => { Promise.resolve(largar()).finally(() => entrada.dispose()); q?.fechar(); };
  try {
    const imagem = await entrada.getPrimaryVideoTrack(); if (!imagem || !(await imagem.canDecode())) throw new Error('este aparelho toca o vídeo do telão, mas não consegue copiá-lo. Converta para MP4 (H.264) e tente de novo');
    q = quadro(...medida(imagem.displayWidth, imagem.displayHeight)); const quadros = new VideoSampleSink(imagem), faixa = await entrada.getPrimaryAudioTrack();
    const som = faixa && await faixa.canDecode() ? await copiarSom(new AudioBufferSink(faixa), trechos, quanto, respirar, parou) : null;
    const onde = s => { let t = trechos[0]; for (const x of trechos) if (x.s0 <= s) t = x; return t.v0 + (t.toca ? Math.min(t.s1 - t.s0, Math.max(0, s - t.s0)) : 0); };
    const seguinte = async () => (await fita.next()).value || null;
    return {
      material: q.material, som, fechar,
      async em(s) {
        const v = onde(s); let mudou = false;
        if (!fita || v < antes - .02 || (prox && v > prox.timestamp + 2)) { await largar(); fita = quadros.samples(v); atual = await seguinte(); prox = atual && await seguinte(); mudou = !!atual; } // voltou ou pulou longe
        antes = v; while (prox && prox.timestamp <= v + .001) { atual.close(); atual = prox; mudou = true; prox = await seguinte(); }
        if (mudou) q.por(g => atual.drawWithFit(g, { fit: 'contain' }));
      },
    };
  } catch (x) { fechar(); throw x; }
}

// o som dos trechos, em silêncio no resto, já comprimido: { pacotes, sr, canais, codec }, ou null
async function copiarSom(fonte, trechos, quanto, respirar, parou) {
  if (!('AudioEncoder' in self)) return null;
  let primeiro = null; for await (const { buffer } of fonte.buffers()) { primeiro = buffer; break; } if (!primeiro) return null;
  const canais = Math.min(2, primeiro.numberOfChannels); let jeito = null, codec = '';
  for (const [nome, c, sampleRate] of [['aac', 'mp4a.40.2', primeiro.sampleRate === 44100 ? 44100 : 48000], ['opus', 'opus', 48000]]) {
    const j = { codec: c, sampleRate, numberOfChannels: canais, bitrate: 192000 }; if (await AudioEncoder.isConfigSupported(j).then(x => x.supported, () => false)) { jeito = j; codec = nome; break; }
  }
  if (!jeito) return null;
  const sr = jeito.sampleRate, pacotes = []; let erro = null, feito = 0; // feito: amostras já escritas
  const cod = new AudioEncoder({ output: (p, meta) => pacotes.push([p, meta]), error: x => { erro = x; } }); cod.configure(jeito);
  const mandar = (dados, m) => { const b = new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: m, numberOfChannels: canais, timestamp: Math.round(feito / sr * 1e6), data: dados }); feito += m; cod.encode(b); b.close(); };
  const calar = ate => { while (feito < ate) { const m = Math.min(sr, ate - feito); mandar(new Float32Array(m * canais), m); } };
  try {
    for (const { s0, s1, v0, toca } of trechos) {
      if (!toca || s1 <= s0) continue; calar(Math.round(s0 * sr)); const fim = Math.round(s1 * sr);
      for await (const { buffer, timestamp } of fonte.buffers(v0, v0 + s1 - s0)) {
        if (parou()) return null; if (erro) throw erro;
        const de = Math.round((s0 + timestamp - v0) * sr), ate = Math.min(fim, Math.round((s0 + timestamp - v0 + buffer.length / buffer.sampleRate) * sr)); if (de - feito > 2) calar(Math.min(fim, de));
        const m = ate - feito, passo = buffer.sampleRate / sr, ultimo = buffer.length - 1; if (m <= 0) continue;
        const dados = new Float32Array(m * canais);
        for (let k = 0; k < canais; k++) {
          const x = buffer.getChannelData(Math.min(k, buffer.numberOfChannels - 1));
          for (let i = 0; i < m; i++) { const p = Math.min(ultimo, Math.max(0, (feito + i - de) * passo)), n = Math.floor(p), f = p - n; dados[k * m + i] = f ? x[n] + (x[Math.min(ultimo, n + 1)] - x[n]) * f : x[n]; }
        }
        mandar(dados, m); while (cod.encodeQueueSize > 30 && !erro) await respirar();
      }
    }
    calar(Math.round(quanto * sr)); await cod.flush(); if (erro) throw erro; return { pacotes, sr, canais, codec };
  } finally { if (cod.state !== 'closed') cod.close(); }
}
