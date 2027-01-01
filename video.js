// Vídeo em MP4, Full HD, até 120 quadros por segundo, feito no próprio navegador e sem picotar em computador nenhum.
// Gravar a tela depende da velocidade do computador; aqui não: filmando ao vivo só se anotam os movimentos (a câmera e os bonecos), e depois a cena é
// desenhada de novo, um quadro de cada vez, com o relógio parado entre um e outro. Demora mais que a cena, mas cada quadro sai no tempo certo.
// O vídeo do telão é do YouTube e a página não pode ler. A pessoa escolhe o trecho e autoriza, e o Chrome copia a aba: o trecho toca uma vez, com som,
// e depois entra no telão da praça, no ponto certo. Sem a cópia, fica uma imagem parada, como na foto, e o vídeo sai sem som.
// Com um vídeo do próprio aparelho no telão (telao-local.js) nada disso é preciso, nem no celular: a imagem e o som entram direto, como apareceram na filmagem.
import { rotular } from './icones.js';
import { janela } from './doca.js';
import { emVoltas, lerVideo } from './telao-local.js';
import { CanvasTexture, MeshBasicMaterial, Quaternion, SRGBColorSpace, Vector3 } from 'three';

const MUXER = './lib/mp4-muxer-5.2.2.js'; // só é baixado na hora de gerar
const CEL = /Android/.test(navigator.userAgent); // no celular: sem a cópia do YouTube no telão (o navegador não deixa), menos memória, e em pé se ele estiver em pé
let L = 1920, A = 1080; const TEMPOS = [30, 60, 120, 180], LEMBRA = 'jogo3d-video-tempo'; // segundos: até quanto se filma ao vivo, à escolha
let MAX = 60; try { const n = +localStorage.getItem(LEMBRA); if (TEMPOS.includes(n)) MAX = n; } catch { /* sem armazenamento */ }
const QUADROS = CEL ? { 60: 26e6, 30: 16e6 } : { 120: 40e6, 60: 26e6, 30: 16e6 }; // quadros por segundo: bits por segundo
const SUAVE = .05, SALTO = 3; // segundos em volta para alisar os trancos da filmagem; metros de um quadro ao outro que contam como corte

// o arquivo sai em pedaços, que o navegador pode guardar no disco: um vídeo longo não precisa caber na memória do celular
function emPedacos() {
  let comeco = null, fim = 0; const partes = [];
  return {
    receber(dados, lugar) {
      if (!comeco) { if (lugar) throw new Error('o arquivo do vídeo saiu fora de ordem'); comeco = dados.slice(); fim = comeco.length; return; }
      if (lugar + dados.length <= comeco.length) { comeco.set(dados, lugar); return; } // no fim, o tamanho é escrito lá no começo
      if (lugar !== fim) throw new Error('o arquivo do vídeo saiu fora de ordem');
      partes.push(new Blob([dados])); fim += dados.length;
    },
    juntar: () => new Blob([comeco, ...partes], { type: 'video/mp4' }),
  };
}

export const podeFilmar = () => 'VideoEncoder' in self && 'VideoFrame' in self && (CEL || matchMedia('(pointer: fine)').matches);

// ---------- os outros na fita: as pessoas da sala, os bonecões, os cachorros, os veículos e as rampas, como apareceram na filmagem ----------
// só na memória, 30 vezes por segundo e só as juntas (uns 13 KB por segundo de cada um); entre uma anotação e outra, o movimento é completado
const JUNTA = 12; // números por junta: lugar, giro, tamanho, se aparece e a transparência (os dois últimos, só nas peças dos veículos)
function novoElenco() {
  const t = [], atores = new Map(), q = new Quaternion(), p = new Vector3(); let i = 0, antes = null;
  const juntas = (grupo, tudo) => { const l = []; if (tudo === false) return [grupo]; grupo.traverse(o => { if (tudo || o.isGroup || o.isBone) l.push(o); }); return l; };
  const some = o => o.material?.transparent ? o.material.opacity : 1, igual = (a, b) => { for (let n = 0; n < a.length; n++) if (a[n] !== b[n]) return false; return true; };
  const ler = l => { const v = new Float32Array(l.length * JUNTA); l.forEach((o, n) => { n *= JUNTA; o.position.toArray(v, n); o.quaternion.toArray(v, n + 3); o.scale.toArray(v, n + 7); v[n + 10] = o.visible ? 1 : 0; v[n + 11] = some(o); }); return v; };
  const escrever = (l, v, w, k, tudo) => l.forEach((o, n) => { if (tudo && n) { const m = (k < .5 ? v : w), j = n * JUNTA; o.visible = m[j + 10] > 0; if (o.material?.transparent) o.material.opacity = m[j + 11]; } n *= JUNTA; o.position.fromArray(v, n).lerp(p.fromArray(w, n), k); o.quaternion.fromArray(v, n + 3).slerp(q.fromArray(w, n + 3), k); o.scale.fromArray(v, n + 7).lerp(p.fromArray(w, n + 7), k); });
  return {
    // outros: [{ grupo, depois(), tudo, nunca }]; depois: o que se acerta quando o grupo muda de lugar; tudo: true, anota cada peça (os veículos), false, só o grupo (as rampas);
    // nunca: fica fora do vídeo (as marcas de pneu e a fumaça, que não se anotam e ficariam paradas no ar)
    anotar(s, outros) {
      if (t.length && s - t[t.length - 1] < .03) return; const n = t.push(s) - 1;
      for (const { grupo, depois, tudo, nunca } of outros) {
        if (nunca) continue; if (!atores.has(grupo)) atores.set(grupo, { depois, tudo, desde: n, partes: juntas(grupo, tudo), poses: [] });
        const a = atores.get(grupo); if (!grupo.visible) continue; // sem pose: não estava em cena
        const v = ler(a.partes), u = a.poses[n - a.desde - 1]; a.poses[n - a.desde] = u && igual(u, v) ? u : v; // parado, não gasta memória
      }
    },
    // antes de montar: quem saiu depois da filmagem volta à cena, e quem chegou depois espera escondido
    abrir(cena, outros) {
      antes = []; i = 0;
      for (const [grupo, { partes, tudo }] of atores) { const saiu = !grupo.parent; antes.push({ grupo, partes, tudo, saiu, visto: grupo.visible, pose: ler(partes) }); if (saiu) cena.add(grupo); }
      for (const { grupo } of outros) if (!atores.has(grupo)) { antes.push({ grupo, visto: grupo.visible }); grupo.visible = false; }
    },
    por(s) {
      if (!t.length) return; while (i < t.length - 1 && t[i + 1] <= s) i++; while (i > 0 && t[i] > s) i--;
      const k = i < t.length - 1 ? Math.min(1, Math.max(0, (s - t[i]) / (t[i + 1] - t[i]))) : 0;
      for (const [grupo, a] of atores) {
        const v = a.poses[i - a.desde], w = i < t.length - 1 ? a.poses[i + 1 - a.desde] : v, perto = k < .5 ? v : w; grupo.visible = !!perto; if (!perto) continue;
        if (v && w && Math.hypot(v[0] - w[0], v[1] - w[1], v[2] - w[2]) < SALTO) escrever(a.partes, v, w, k, a.tudo); else escrever(a.partes, perto, perto, 0, a.tudo);
        a.depois?.();
      }
    },
    // acabou (ou desistiu): todos voltam para onde estavam
    fechar() {
      for (const { grupo, partes, tudo, saiu, visto, pose } of antes || []) {
        grupo.visible = visto; if (!pose) continue; escrever(partes, pose, pose, 0, tudo); atores.get(grupo).depois?.();
        if (saiu) { grupo.removeFromParent(); grupo.traverse(o => o.geometry?.dispose()); }
      }
      antes = null;
    },
  };
}

// ---------- a fita: por onde a câmera e o boneco passaram ----------
function novaFita(camera, corpo, circulo, telao) { // circulo: a fita das fotos e dos painéis em volta do boneco (circulo.js); telao: a do telão, que sobe e desce (projetor.js)
  const elenco = novoElenco();
  const partes = []; corpo.traverse(o => { if (o !== corpo) partes.push(o); });
  const t = [], cam = [], giro = [], pe = [], rumo = [], tam = [], pose = [], visto = [], nevoa = [], abertura = [], peixe = [], grande = []; // abertura, peixe e grande: a lente (o campo de visão, o olho de peixe e a grande angular)
  const q = new Quaternion(), q2 = new Quaternion(), p = new Vector3();
  let i = 0, tamanho = null;
  // o trecho [i, i + 1] onde cai o segundo s, e quanto dele já passou
  const achar = s => { while (i < t.length - 2 && t[i + 1] <= s) i++; while (i > 0 && t[i] > s) i--; return Math.min(1, Math.max(0, (s - t[i]) / (t[i + 1] - t[i]))); };
  const corte = k => cam[k].distanceTo(cam[k + 1]) > SALTO || pe[k].distanceTo(pe[k + 1]) > SALTO;
  return {
    circulo, telao, abrir(cena, outros) { tamanho = corpo.scale.clone(); elenco.abrir(cena, outros); telao.abrir(); }, fechar() { if (tamanho) corpo.scale.copy(tamanho); elenco.fechar(); telao.fechar(); },
    get dura() { return t.length > 1 ? t[t.length - 1] : 0; },
    anotar(s, fundo, outros) {
      if (t.length && s <= t[t.length - 1]) return; elenco.anotar(s, outros); circulo.anotar(s); telao.anotar(s);
      t.push(s); cam.push(camera.position.clone()); giro.push(camera.quaternion.clone()); pe.push(corpo.position.clone()); rumo.push(corpo.quaternion.clone()); tam.push(corpo.scale.clone()); /* nos veículos o boneco encolhe */ visto.push(corpo.visible); nevoa.push(fundo); abertura.push(camera.fov); peixe.push(camera.userData.peixe || 0); grande.push(camera.userData.grande || 0);
      const v = new Float32Array(partes.length * 7); partes.forEach((o, n) => { o.position.toArray(v, n * 7); o.quaternion.toArray(v, n * 7 + 3); }); pose.push(v);
    },
    // põe a câmera e o boneco onde estavam no segundo s; devolve a distância da neblina
    por(s) {
      elenco.por(s); telao.por(s); const k = achar(s), a = i, pula = corte(a), perto = pula ? Math.round(k) : k, b = a + 1;
      let de = 0, ate = t[t.length - 1]; // o alisamento não atravessa um corte
      for (let n = a; n >= 0 && t[n + 1] > s - SUAVE * 2; n--) if (corte(n)) { de = n === a && k < .5 ? de : t[n + 1]; if (n !== a || k >= .5) break; }
      for (let n = a; n < t.length - 1 && t[n] < s + SUAVE * 2; n++) if (corte(n) && !(n === a && k >= .5)) { ate = t[n]; break; }
      camera.position.set(0, 0, 0); corpo.position.set(0, 0, 0); let soma = 0, graus = 0, curvo = 0, amplo = 0; const g = [0, 0, 0, 0];
      for (let n = -4; n <= 4; n++) {
        const u = n / 2, peso = Math.exp(-u * u / 2), f = achar(Math.min(ate, Math.max(de, s + u * SUAVE)));
        camera.position.addScaledVector(p.lerpVectors(cam[i], cam[i + 1], f), peso); graus += (abertura[i] + (abertura[i + 1] - abertura[i]) * f) * peso; curvo += (peixe[i] + (peixe[i + 1] - peixe[i]) * f) * peso; amplo += (grande[i] + (grande[i + 1] - grande[i]) * f) * peso; corpo.position.addScaledVector(p.lerpVectors(pe[i], pe[i + 1], f), peso);
        q.slerpQuaternions(giro[i], giro[i + 1], f); const sinal = g[0] * q.x + g[1] * q.y + g[2] * q.z + g[3] * q.w < 0 ? -peso : peso;
        g[0] += q.x * sinal; g[1] += q.y * sinal; g[2] += q.z * sinal; g[3] += q.w * sinal; soma += peso;
      }
      camera.position.divideScalar(soma); camera.fov = graus / soma; camera.userData.peixe = curvo / soma; camera.userData.grande = amplo / soma; camera.updateProjectionMatrix(); corpo.position.divideScalar(soma); camera.quaternion.set(...g).normalize(); i = a;
      corpo.quaternion.slerpQuaternions(rumo[a], rumo[b], perto); corpo.scale.lerpVectors(tam[a], tam[b], perto); corpo.visible = visto[perto < .5 ? a : b];
      const v = pose[a], w = pose[b];
      partes.forEach((o, n) => { n *= 7; o.position.fromArray(v, n).lerp(p.fromArray(w, n), perto); o.quaternion.copy(q.fromArray(v, n + 3).slerp(q2.fromArray(w, n + 3), perto)); });
      return nevoa[a] + (nevoa[b] - nevoa[a]) * perto;
    },
  };
}

// ---------- o codificador: o do navegador; o da placa de vídeo só na falta dele (na Intel ele entrega um décimo dos bits pedidos, e a imagem sai em blocos) ----------
async function escolher(fps) {
  const jeitos = ['prefer-software', 'prefer-hardware'], codecs = ['avc1.640033', 'avc1.4d0033', 'avc1.420033'];
  if (CEL) { jeitos.reverse(); codecs.push('avc1.64002a', 'avc1.4d002a', 'avc1.42002a'); } // no celular a placa dá conta, e o processador não
  for (const hardwareAcceleration of jeitos) for (const codec of codecs) {
    const jeito = { codec, width: L, height: A, bitrate: QUADROS[fps], framerate: fps, hardwareAcceleration, bitrateMode: hardwareAcceleration === 'prefer-hardware' ? 'constant' : 'variable', latencyMode: 'quality', avc: { format: 'avc' } };
    try {
      if (!(await VideoEncoder.isConfigSupported(jeito)).supported) continue;
      let saiu = 0, erro = null; const e = new VideoEncoder({ output: () => { saiu++; }, error: x => { erro = x; } }); e.configure(jeito);
      const c = new OffscreenCanvas(L, A); c.getContext('2d').fillRect(0, 0, L, A);
      for (let n = 0; n < 3; n++) { const f = new VideoFrame(c, { timestamp: Math.round(n * 1e6 / fps) }); e.encode(f); f.close(); }
      await e.flush(); if (e.state !== 'closed') e.close(); if (saiu === 3 && !erro) return jeito;
    } catch { /* este não serve: tenta o próximo */ }
  }
  throw new Error('este navegador não consegue gravar MP4 em Full HD. Tente no Chrome ou no Edge atualizado');
}

// ---------- a cópia do telão: imagem (comprimida pela placa de vídeo, na memória) e som (já em AAC) ----------
const podeCopiar = () => !CEL && 'MediaStreamTrackProcessor' in self && !!navigator.mediaDevices?.getDisplayMedia;
// tem de ser chamada dentro do clique: o navegador só pergunta assim
const pedirAba = () => navigator.mediaDevices.getDisplayMedia({ video: { displaySurface: 'browser', cursor: 'never', frameRate: 30 }, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }, preferCurrentTab: true, selfBrowserSurface: 'include', surfaceSwitching: 'exclude' });

// silencio: segundos sem som no começo (na filmagem o telão ligou depois)
async function copiarTelao(telao, fluxo, desde, dura, silencio, parou, andou) {
  const TL = 1280, TA = 720, pedacos = [], som = [], espera = ms => new Promise(ok => setTimeout(ok, ms)), leitores = [];
  const [faixa] = fluxo.getVideoTracks(), [faixaSom] = fluxo.getAudioTracks(); let erro = null, cod = null, codSom = null, sr = 0, canais = 0;
  try {
    if (faixa.getSettings().displaySurface !== 'browser') throw new Error('na janela do Chrome, escolha esta aba');
    await espera(800); // o navegador abre a faixa de aviso e a página muda de tamanho
    await faixa.applyConstraints({ frameRate: 30, cursor: 'never' }).catch(() => {}); // na filmagem vinha devagar, para não pesar
    let escondido = false, chegou = 0; const camada = telao.camada;
    if ('RestrictionTarget' in self) try { await faixa.restrictTo(await RestrictionTarget.fromElement(camada)); escondido = true; } catch { /* navegador antigo: na frente de tudo */ }
    const toca = await telao.copiar(desde, escondido), ini = performance.now();
    const falhou = x => { erro = x; }; let config = null;
    const base = { width: TL, height: TA, framerate: 30, latencyMode: 'realtime' }, daPlaca = { ...base, codec: 'avc1.64001f', bitrate: 16e6, bitrateMode: 'constant', hardwareAcceleration: 'prefer-hardware', avc: { format: 'avc' } }; // a placa: o processador já está ocupado com o YouTube
    const placa = await VideoEncoder.isConfigSupported(daPlaca).then(x => x.supported, () => false);
    cod = new VideoEncoder({ output: (p, meta) => { config ||= meta?.decoderConfig; pedacos.push(p); }, error: falhou }); cod.configure(placa ? daPlaca : { ...base, codec: 'vp8', bitrate: 10e6 });
    const limite = performance.now() + (dura + 25) * 1000; let t0 = null, comecou = 0, amostras = 0, n = 0;
    const fim = () => erro || parou() || faixa.readyState === 'ended' || performance.now() > limite || (comecou && (toca.acabou() || performance.now() - comecou > dura * 1000 + 200));
    // o próximo pedaço, ou {} se nada chegou em meio segundo (o pedido continua valendo para a próxima vez: nenhum quadro se perde)
    const pedidos = new Map(), ler = async l => { if (!pedidos.has(l)) pedidos.set(l, l.read()); const r = await Promise.race([pedidos.get(l), espera(500)]); if (r) pedidos.delete(l); return r || {}; };
    const imagem = async () => {
      const l = new MediaStreamTrackProcessor({ track: faixa }).readable.getReader(); leitores.push(l);
      while (!fim()) {
        if (escondido && !chegou && performance.now() - ini > 2000) { escondido = false; await faixa.restrictTo(null).catch(() => {}); telao.naFrente(); } // escondido não veio imagem: vem para a frente
        const { value: f, done } = await ler(l); if (done) return; if (!f) continue; chegou++; andou(comecou ? (performance.now() - comecou) / 1000 : 0);
        if (!comecou && toca.segundo() >= desde) comecou = performance.now();
        if (comecou && cod.encodeQueueSize < 8) {
          const r = toca.tela.getBoundingClientRect(), b = escondido ? camada.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth }, e = f.visibleRect.width / b.width, par = v => Math.floor(v / 2) * 2; // só o tocador, sem as beiras
          t0 ??= f.timestamp; const q = new VideoFrame(f, { timestamp: f.timestamp - t0, visibleRect: { x: f.visibleRect.x + par((r.left - b.left) * e), y: f.visibleRect.y + par((r.top - b.top) * e), width: par(r.width * e), height: par(r.height * e) }, displayWidth: TL, displayHeight: TA }); cod.encode(q, { keyFrame: !n++ }); q.close();
        }
        f.close();
      }
    };
    const audio = async () => {
      if (!faixaSom || !('AudioEncoder' in self)) return;
      const l = new MediaStreamTrackProcessor({ track: faixaSom }).readable.getReader(); leitores.push(l);
      while (!fim()) {
        const { value: a, done } = await ler(l); if (done) return; if (!a) continue;
        if (comecou && (!sr || amostras / sr < silencio + dura)) {
          if (!codSom) {
            sr = a.sampleRate; canais = Math.min(2, a.numberOfChannels); const jeito = { codec: 'mp4a.40.2', sampleRate: sr, numberOfChannels: canais, bitrate: 192000 };
            if (!(await AudioEncoder.isConfigSupported(jeito)).supported) { a.close(); return; }
            codSom = new AudioEncoder({ output: (p, meta) => som.push([p, meta]), error: falhou }); codSom.configure(jeito);
            for (const ate = Math.round(silencio * sr); amostras < ate;) { const m = Math.min(sr, ate - amostras), b = new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: m, numberOfChannels: canais, timestamp: Math.round(amostras / sr * 1e6), data: new Float32Array(m * canais) }); amostras += m; codSom.encode(b); b.close(); }
          }
          const m = a.numberOfFrames, dados = new Float32Array(m * canais); for (let k = 0; k < canais; k++) a.copyTo(dados.subarray(k * m, k * m + m), { planeIndex: k, format: 'f32-planar' });
          const b = new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: m, numberOfChannels: canais, timestamp: Math.round(amostras / sr * 1e6), data: dados }); amostras += m; codSom.encode(b); b.close();
        }
        a.close();
      }
    };
    await Promise.all([imagem(), audio()]); if (erro) throw erro; if (parou()) return null;
    await cod.flush(); await codSom?.flush(); if (!pedacos.length) throw new Error('a cópia do telão veio vazia');
    return { pedacos, config, som: som.length ? { pacotes: som, sr, canais } : null, L: TL, A: TA };
  } finally {
    for (const l of leitores) l.cancel().catch(() => {}); // o quadro que ainda vinha é largado
    for (const t of fluxo.getTracks()) t.stop();
    for (const x of [cod, codSom]) if (x && x.state !== 'closed') x.close(); telao.largar();
  }
}

// o telão da praça tocando a cópia: em(s) põe nele a imagem do segundo s
function tocarCopia({ pedacos, config, L: l, A: a }, respirar) {
  const c = document.createElement('canvas'); c.width = l; c.height = a; const g = c.getContext('2d', { alpha: false }), mapa = new CanvasTexture(c); mapa.colorSpace = SRGBColorSpace; mapa.anisotropy = 4;
  const material = new MeshBasicMaterial({ map: mapa, toneMapped: false, fog: false }), prontos = []; let i = 0, esvaziou = false, erro = null, posto = null;
  const d = new VideoDecoder({ output: f => prontos.push(f), error: x => { erro = x; } }); d.configure(config || { codec: 'vp8', codedWidth: l, codedHeight: a });
  return {
    material,
    async em(s) {
      for (;;) {
        if (erro) throw erro;
        while (prontos.length > 1 && prontos[1].timestamp <= s * 1e6) prontos.shift().close();
        if (prontos.length > 1) break;
        if (i < pedacos.length) { if (d.decodeQueueSize < 4) d.decode(pedacos[i++]); await respirar(); } else if (!esvaziou) { esvaziou = true; await d.flush(); } else break;
      }
      if (prontos[0] && prontos[0] !== posto) { posto = prontos[0]; g.drawImage(posto, 0, 0, l, a); mapa.needsUpdate = true; }
    },
    fechar() { for (const f of prontos) f.close(); prontos.length = 0; if (d.state !== 'closed') d.close(); mapa.dispose(); material.dispose(); },
  };
}

// jogo (cidade.js): cena, outros() (quem mais se mexe na praça: [{ grupo, depois() }]), telao (projetor.js), pausar(sim), camera, corpo() (o grupo do boneco), circulo() (uma fita nova do círculo de fotos), tela (o canvas do 3D), pintar(g, w, h) (o céu), livreCam,
// preparar() (promessa), comecar(relogio), passo(relogio, fita, segundo), terminar()
export function filmadora(area, jogo) {
  const novo = (tag, classe, pai, texto = '') => { const el = document.createElement(tag); el.className = classe; el.textContent = texto; if (tag === 'button') el.type = 'button'; pai.append(el); return el; };
  const { camera, livreCam, tela, telao } = jogo;
  const PODE = CEL ? 'Deixe esta tela aberta até acabar.' : 'Pode usar outra aba enquanto isso; só não feche esta.';
  let comTelao = true;
  let fita = null, inicio = 0, dia = 0, fps = CEL ? 60 : 120, gerando = false;

  const abrir = novo('button', 'chip', area.querySelector('.vista-topo')); rotular(abrir, 'video', 'Vídeo'); abrir.classList.add('video-abrir'); area.classList.add('pode-filmar'); abrir.title = 'Criar vídeo'; abrir.setAttribute('aria-label', 'Criar vídeo'); abrir.setAttribute('aria-expanded', false);
  const menu = novo('div', 'video-menu folha', area); menu.hidden = true; menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-label', 'Criar vídeo');
  novo('h2', '', menu, 'Criar vídeo em Full HD'); const avisarJanela = janela(area, 'video', () => mostrar(false));
  const linhaFps = novo('div', 'video-linha', menu), botoesFps = Object.keys(QUADROS).map(Number).sort((a, b) => b - a).map(n => {
    const b = novo('button', 'chip', linhaFps, `${n} quadros`); b.addEventListener('click', () => { fps = n; marcar(); }); return [n, b];
  });
  const relogioDe = s => { const t = Math.floor(s + .05); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; }, segundos = s => `${Math.round(s * 10) / 10} s`.replace('.', ',');
  const linhaTempo = novo('div', 'video-linha', menu), botoesTempo = TEMPOS.map(n => {
    const b = novo('button', 'chip', linhaTempo, n < 60 ? `${n} s` : `${n / 60} min`); b.setAttribute('aria-label', `Filmar até ${n < 60 ? `${n} segundos` : n === 60 ? '1 minuto' : `${n / 60} minutos`}`);
    b.addEventListener('click', () => { MAX = n; try { localStorage.setItem(LEMBRA, n); } catch { /* sem armazenamento */ } marcar(); }); return [n, b];
  });
  linhaTempo.setAttribute('role', 'group'); linhaTempo.setAttribute('aria-label', 'Até quanto tempo filmar');
  const aviso = document.createElement('p');
  const marcar = () => {
    for (const [n, b] of botoesFps) b.setAttribute('aria-pressed', n === fps); for (const [n, b] of botoesTempo) b.setAttribute('aria-pressed', n === MAX);
    aviso.textContent = `Filme até ${MAX < 60 ? `${MAX} segundos` : MAX === 60 ? '1 minuto' : `${MAX / 60} minutos`} andando à vontade; dá para parar antes. O arquivo fica com até ${Math.round(QUADROS[fps] * MAX / 8e6 / 10) * 10} MB. Depois ${CEL ? 'o site monta o vídeo, sem picotar: em pé ou deitado, como estiver o celular. ' : 'o site monta o vídeo, sem picotar. '}${telao.local ? 'O seu vídeo sai no telão com imagem e som.' : CEL ? 'O YouTube no telão sai como imagem parada e sem som; um vídeo do aparelho sai completo.' : 'Com o YouTube no telão, você escolhe o trecho e autoriza a cópia; um vídeo do aparelho entra direto.'}${CEL && MAX > 60 ? ' Vídeo longo demora para montar: com 30 quadros fica bem mais rápido.' : ''}`;
  }; marcar();
  const bTelao = novo('button', 'chip', menu, 'Com o vídeo e o som do telão'); bTelao.addEventListener('click', () => { comTelao = !comTelao; bTelao.setAttribute('aria-pressed', comTelao); }); bTelao.setAttribute('aria-pressed', comTelao);
  const opcao = (desenho, texto, fazer) => { const b = rotular(novo('button', 'chip', menu), desenho, texto); b.addEventListener('click', () => { mostrar(false); fazer(); }); return b; };
  const bMeu = novo('button', 'chip', menu); bMeu.addEventListener('click', () => telao.escolherArquivo(erro => { if (erro) avisar(erro); else if (!menu.hidden) mostrar(true); }));
  opcao('filmar', 'Filmar agora', filmar).classList.add('principal');
  const bAngulos = opcao('lugar', 'Passar pelas cenas guardadas', () => gerar('angulos'));
  opcao('tour', 'Tour pronto', () => gerar('tour'));
  menu.append(aviso);
  function mostrar(sim) {
    if (sim) avisarJanela();
    menu.hidden = !sim; abrir.setAttribute('aria-expanded', sim); if (!sim) return;
    marcar(); rotular(bMeu, 'telao', telao.local ? 'Trocar o meu vídeo do telão' : 'Pôr um vídeo meu no telão'); bTelao.hidden = !telao.ligado || !(telao.local || podeCopiar()); bAngulos.disabled = livreCam.guardados < 2; bAngulos.title = bAngulos.disabled ? 'Guarde pelo menos 2 cenas no botão Câmera, em Cenas' : '';
  }
  abrir.addEventListener('click', () => { abrir.blur(); if (!fita && !gerando) mostrar(menu.hidden); });
  tela.addEventListener('pointerdown', () => mostrar(false));

  // ---------- filmando ao vivo ----------
  const parar = novo('button', 'chip video-parar', area); parar.hidden = true; parar.addEventListener('click', cortar);
  const soltarAba = f => { for (const t of f?.getTracks() || []) t.stop(); };
  function filmar() {
    if (fita || gerando) return;
    fita = novaFita(camera, jogo.corpo(), jogo.circulo(), telao.fita()); inicio = 0; dia = Date.now(); parar.textContent = `Parar 0:00 de ${relogioDe(MAX)}`; parar.hidden = false;
    acordada = CEL ? navigator.wakeLock?.request('screen').catch(() => null) : null; // a tela não apaga enquanto filma
  }
  let acordada = null;
  function cortar() {
    acordada?.then(x => x?.release()); acordada = null;
    const f = fita; fita = null; parar.hidden = true; parar.blur(); if (f && f.dura > .3) gerar('fita', f);
  }

  // ---------- a janela de escolher o trecho do telão: devolve { desde, fluxo } (fluxo null: seguir sem o telão) ou undefined se a pessoa cancelou ----------
  async function escolherTrecho(caixa, quanto, desde, desistiu) { // só com o YouTube: o vídeo do aparelho entra direto
    const resto = [...caixa.children]; for (const el of resto) el.hidden = true; caixa.classList.add('larga');
    const linha = () => novo('div', 'video-linha', caixa), feitos = [];
    const por = el => { feitos.push(el); return el; };
    por(novo('b', '', caixa, 'Escolha o trecho do telão')); const lugar = por(novo('div', 'video-lugar', caixa)), previa = telao.previa(lugar);
    const regua = por(novo('input', '', caixa)); regua.type = 'range'; regua.min = 0; regua.step = .1; regua.setAttribute('aria-label', 'Onde o trecho começa');
    const pontas = por(novo('div', 'video-pontas', caixa)), eIni = novo('span', '', pontas), eDura = novo('span', 'video-dura', pontas), eFim = novo('span', '', pontas), passos = por(linha());
    let tocando = true, pulei = 0, adiado = 0, saiu = false;
    const fim = () => Math.max(0, (previa.dura || desde + quanto + 60) - quanto - 1);
    const mostrarTrecho = () => { const m = fim().toFixed(1); if (regua.max !== m) regua.max = m; regua.value = desde;
      // a alça da barra é o próprio trecho, do início ao fim, na proporção do vídeo inteiro
      regua.style.setProperty('--trecho', `${Math.max(16, Math.round(regua.clientWidth * quanto / (fim() + quanto)))}px`);
      for (const [el, t] of [[eIni, `Início ${relogioDe(desde)}`], [eDura, segundos(quanto)], [eFim, `Fim ${relogioDe(desde + quanto)}`]]) if (el.textContent !== t) el.textContent = t;
      regua.setAttribute('aria-valuetext', `de ${eIni.textContent.slice(7)} até ${eFim.textContent.slice(4)}`); };
    const saltar = () => { clearTimeout(adiado); adiado = 0; pulei = performance.now(); previa.ir(desde); };
    const mudar = s => { desde = Math.min(fim(), Math.max(0, s)); mostrarTrecho(); pulei = performance.now(); clearTimeout(adiado); adiado = setTimeout(saltar, 200); }; // arrastando, só pula quando a mão para
    regua.addEventListener('input', () => mudar(+regua.value));
    const passo = s => { const b = novo('button', 'chip', passos, `${s > 0 ? '+' : '−'}${Math.abs(s)} s`); b.addEventListener('click', () => mudar(desde + s)); };
    passo(-5); passo(-1); const bToca = novo('button', 'chip', passos, 'Pausar'); passo(1); passo(5);
    const tocar = sim => { tocando = sim; bToca.textContent = sim ? 'Pausar' : 'Ouvir o trecho'; previa.tocar(sim); if (sim) saltar(); };
    bToca.addEventListener('click', () => tocar(!tocando));
    const dica = por(novo('p', '', caixa, 'Ao clicar em Usar este trecho, o Chrome pergunta se pode copiar a aba: deixe o áudio ligado e clique em Compartilhar.')), botoes = por(linha());
    const usar = novo('button', 'chip principal', botoes, 'Usar este trecho'), sem = novo('button', 'chip', botoes, 'Seguir sem o telão'), bSair = novo('button', 'chip', botoes, 'Cancelar'); bSair.addEventListener('click', () => resto.at(-1).click());
    mudar(desde); usar.focus({ preventScroll: true });
    // a prévia fica dando voltas dentro do trecho
    const vigia = setInterval(() => {
      if (desde > fim()) mudar(fim()); else mostrarTrecho();
      const s = previa.segundo; if (tocando && !adiado && s !== null && performance.now() - pulei > 2500 && (s > desde + quanto || s < desde - 1.5)) saltar();
    }, 200);
    try {
      return await Promise.race([desistiu, new Promise(ok => {
        sem.addEventListener('click', () => ok({ desde, fluxo: null }));
        usar.addEventListener('click', () => {
          usar.disabled = sem.disabled = true; const antes = tocando; if (antes) tocar(false);
          pedirAba().then(fluxo => { if (saiu) soltarAba(fluxo); else ok({ desde, fluxo }); }, () => { usar.disabled = sem.disabled = false; dica.textContent = 'O Chrome não recebeu a autorização. Clique de novo e escolha Compartilhar, ou siga sem o telão.'; if (antes) tocar(true); });
        });
      })]);
    } finally { saiu = true; clearInterval(vigia); clearTimeout(adiado); previa.fechar(); for (const el of feitos) el.remove(); for (const el of resto) el.hidden = false; caixa.classList.remove('larga'); }
  }

  // ---------- o quadro pronto: o céu, o desenho 3D e o convite no fim do tour ----------
  const c = document.createElement('canvas'), ceu = document.createElement('canvas'); let g = null, pintado = -1e9, convite = 0;
  function compor(relogio, dt) {
    if (relogio - pintado > 5000) { pintado = relogio; jogo.pintar(ceu.getContext('2d'), L, A); }
    g.drawImage(ceu, 0, 0); g.drawImage(tela, 0, 0, L, A);
    convite = livreCam.convidando ? Math.min(1, convite + dt) : 0; if (!convite) return;
    const letra = getComputedStyle(area).fontFamily, x = L / 2, y = A * .66;
    g.save(); g.globalAlpha = convite; g.fillStyle = 'rgba(29,27,24,.78)'; g.beginPath(); g.roundRect(x - 290, y - 82, 580, 164, 34); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `400 34px ${letra}`; g.fillText('Visite', x, y - 20); g.font = `700 48px ${letra}`; g.fillText('3d.slparaitinga.com', x, y + 42); g.restore();
  }

  // ---------- montando o vídeo ----------
  async function gerar(tipo, rolo = null) {
    if (gerando) return; [L, A] = CEL && area.clientHeight > area.clientWidth ? [1080, 1920] : [1920, 1080]; const quanto = rolo ? rolo.dura : livreCam.duracao(tipo), vazio = rolo ? rolo.telao.ligou ?? quanto : 0, tocando = quanto - vazio; let fluxo = null; // vazio: quanto da filmagem passou antes de o telão ligar
    gerando = true;
    const n = fps, veu = novo('div', 'video-veu', area), caixa = novo('div', 'video-caixa', veu); caixa.setAttribute('role', 'dialog'); caixa.setAttribute('aria-label', 'Montando o vídeo');
    const titulo = novo('b', '', caixa, 'Preparando…'), barra = novo('progress', '', caixa), falta = novo('p', '', caixa, PODE), bCancelar = novo('button', 'chip', caixa, 'Cancelar');
    let cancelado = false, comecou = false, cod = null, erro = null; const desistiu = new Promise(ok => { bCancelar.addEventListener('click', () => { cancelado = true; ok(); }); });
    const tecla = ev => { ev.stopImmediatePropagation(); if (ev.key === 'Escape') { ev.preventDefault(); bCancelar.click(); } }; addEventListener('keydown', tecla, true); // o boneco não anda enquanto isso
    const real = performance.now.bind(performance), dataReal = Date.now, canal = new MessageChannel(), respirar = () => new Promise(ok => { canal.port1.onmessage = ok; canal.port2.postMessage(0); }); // não para com a aba escondida
    let copia = null, filme = null, recuo = vazio; const acesa = CEL ? navigator.wakeLock?.request('screen').catch(() => null) : null; // a tela não apaga no meio
    try {
      const meu = rolo ? rolo.telao.local : telao.local;
      if (comTelao && meu) {
        telao.dormir(true); let trechos = rolo?.telao.trechos;
        if (!rolo) trechos = emVoltas(0, quanto, meu.dura); // passando pelas cenas: o vídeo desde o começo, sem perguntar nada; sendo mais curto, recomeça
        if (trechos.length) { titulo.textContent = 'Preparando o seu vídeo…'; barra.removeAttribute('value'); filme = await lerVideo(meu.arquivo, trechos, quanto, respirar, () => cancelado); if (cancelado) return; copia = filme; recuo = 0; }
      } else if (comTelao && telao.ligado && !telao.local && tocando > 1 && podeCopiar()) {
        jogo.pausar(true); // nesta parte a placa fica só para o vídeo do YouTube
        try {
          const trecho = await escolherTrecho(caixa, tocando, rolo ? rolo.telao.ponto : telao.segundo, desistiu);
          if (cancelado) { trecho?.fluxo && soltarAba(trecho.fluxo); return; } fluxo = trecho.fluxo;
          if (fluxo) {
            veu.classList.add('fechado'); barra.max = tocando + 5; barra.value = 0; titulo.textContent = 'Etapa 1 de 2: copiando o telão'; falta.textContent = `Leva cerca de ${Math.ceil(tocando) + 8} s. Fique nesta aba até a etapa 2.`;
            copia = await copiarTelao(telao, fluxo, trecho.desde, tocando, vazio, () => cancelado, s => { barra.value = s ? 5 + s : 0; }); if (cancelado) return;
          }
        } finally { telao.largar(); jogo.pausar(false); veu.classList.remove('fechado'); }
        titulo.textContent = 'Preparando…'; barra.hidden = false; barra.removeAttribute('value'); falta.textContent = PODE;
        if (copia) filme = tocarCopia(copia, respirar);
      }
      const pronto = await Promise.race([Promise.all([import(MUXER), escolher(n), jogo.preparar(filme?.material, rolo?.telao), rolo?.circulo.preparar()]), desistiu]);
      if (cancelado) return;
      const [{ Muxer, StreamTarget }, jeito] = pronto;
      const arquivo = emPedacos(), alvo = new StreamTarget({ onData: arquivo.receber, chunked: true, chunkSize: 4 * 1024 * 1024 }), mp4 = new Muxer({ target: alvo, fastStart: false, video: { codec: 'avc', width: L, height: A, frameRate: n }, ...(copia?.som && { audio: { codec: copia.som.codec || 'aac', numberOfChannels: copia.som.canais, sampleRate: copia.som.sr } }) });
      for (const [pacote, meta] of copia?.som?.pacotes || []) if (!(pacote.timestamp >= (rolo?.telao.desligou ?? Infinity) * 1e6)) mp4.addAudioChunk(pacote, meta); // o telão desligou: acabou o som
      cod = new VideoEncoder({ output: (pedaco, meta) => mp4.addVideoChunk(pedaco, meta), error: x => { erro = x; } }); cod.configure(jeito);
      c.width = ceu.width = L; c.height = ceu.height = A; g = c.getContext('2d', { alpha: false }); pintado = -1e9; convite = 0;

      const t0 = real(), d0 = rolo ? dia : dataReal(); let relogio = t0;
      performance.now = () => relogio; Date.now = () => d0 + (relogio - t0); // o relógio do jogo é o do vídeo
      comecou = true; jogo.comecar(relogio, L, A); rolo?.abrir(jogo.cena, jogo.outros());
      c.className = 'video-quadro'; veu.prepend(c); veu.classList.add('montando'); // o próprio quadro do vídeo na tela, e o progresso numa faixa embaixo
      if (!rolo) livreCam.gravar(tipo);
      const total = Math.max(1, Math.round(quanto * n)); barra.max = total;
      let contei = -1e9;
      for (let i = 0; i < total; i++) {
        relogio = t0 + (i + 1) * 1000 / n; await filme?.em(Math.max(0, i / n - recuo)); jogo.passo(relogio, rolo, i / n); compor(relogio, 1 / n);
        const f = new VideoFrame(c, { timestamp: Math.round(i * 1e6 / n), duration: Math.round(1e6 / n) }); cod.encode(f, { keyFrame: i % (n * 2) === 0 }); f.close();
        do await respirar(); while (cod.encodeQueueSize > 4 && !erro && !cancelado);
        if (erro) throw erro; if (cancelado) return;
        if (real() - contei > 500) {
          contei = real(); const resta = (contei - t0) / (i + 1) * (total - i - 1) / 1000; barra.value = i + 1; titulo.textContent = `${copia?.pedacos ? 'Etapa 2 de 2: montando' : 'Montando o vídeo:'} ${Math.floor((i + 1) / total * 100)}%`;
          if (i > n / 2) falta.textContent = `Falta ${resta > 90 ? `cerca de ${Math.round(resta / 60)} min` : `menos de ${Math.max(5, Math.ceil(resta / 5) * 5)} s`}. ${CEL ? 'Deixe esta tela aberta.' : 'Pode usar outra aba; só não feche esta.'}`;
        }
      }
      await cod.flush(); if (erro) throw erro; mp4.finalize();
      entregar(arquivo.juntar(), n, total / n);
    } catch (x) { console.error(x); avisar(`Não deu para criar o vídeo: ${x.message || x}.`); }
    finally {
      delete performance.now; Date.now = dataReal; removeEventListener('keydown', tecla, true); canal.port1.close();
      if (cod && cod.state !== 'closed') cod.close();
      acesa?.then(x => x?.release()); soltarAba(fluxo); filme?.fechar(); if (!comecou) jogo.largar(); rolo?.circulo.fechar();
      if (comecou) { if (rolo) rolo.fechar(); else livreCam.mostrar(); jogo.terminar(); }
      c.width = c.height = ceu.width = ceu.height = 1; veu.remove(); gerando = false;
    }
  }
  function avisar(texto) { const el = novo('div', 'vista-foto', area); novo('p', '', el, texto); const x = novo('button', 'chip', el, 'Fechar'); x.addEventListener('click', () => el.remove()); x.focus(); }
  function entregar(blob, n, dura) {
    const url = URL.createObjectURL(blob), el = novo('div', 'vista-foto video-pronto', area); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Seu vídeo');
    const v = novo('video', '', el); v.src = url; v.controlsList = 'noplaybackrate'; v.controls = v.loop = v.muted = true; v.playsInline = true;
    novo('p', '', el, `${Math.round(dura)} s · ${L}×${A} · ${n} quadros por segundo · ${Math.max(1, Math.round(blob.size / 1e6))} MB`);
    const linha = novo('div', 'foto-botoes', el), salvar = rotular(novo('a', 'chip principal', linha), 'baixar', 'Salvar MP4'); salvar.href = url; salvar.download = `praca-sao-luiz-${n}fps.mp4`;
    rotular(novo('button', 'chip', linha), 'fechar', 'Fechar').addEventListener('click', () => { el.remove(); v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); });
    salvar.focus();
  }

  return {
    // depois de cada quadro desenhado na tela (t em ms)
    anotar(t, fundo) {
      if (!fita) return; inicio ||= t; const s = (t - inicio) / 1000; fita.anotar(s, fundo, jogo.outros());
      const texto = `Parar ${relogioDe(s)} de ${relogioDe(MAX)}`; if (parar.textContent !== texto) parar.textContent = texto;
      if (s >= MAX) cortar();
    },
  };
}
