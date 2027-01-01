// Os brinquedos da praça: um aviãozinho e um carrinho, cada um num canto. Quem chega perto encolhe, como por encanto, cabe no brinquedo e sobrevoa a praça
// (com teto de altura e sem passar das casas) ou dirige por ela, com rampas e turbo. Longe, volta ao tamanho.
// Só neste aparelho: para os outros, a pessoa continua parada onde subiu.
import * as THREE from 'three';
import { rotular } from './icones.js';
import { manche, apontar, pilotar, ESPORTE } from './manche.js';
import { motor } from './motor.js';
import { carrinho } from './carrinho.js';
import { jipe } from './jipe.js';
import { fusca } from './fusca.js';
import { aviao } from './aviaozinho.js';
import { rampas } from './rampas.js';
import { batidas, poeira } from './batidas.js';
import { alturas } from './alturas.js';
import { pneus } from './pneus.js';
import { sombraMole } from './tempo.js';
import { loopings, RAMPAS_DE_RUA } from './looping.js';
import { helicoptero, vooDoHelicoptero, PATIM } from './helicoptero.js';
import { megaRampa, TRUQUES } from './megarampa.js';

const ESCALA = .6, MENOR = .36 * ESCALA, VOA = 11, TURBO = 2.2, ENCHE = 5, PESO = 8, // o tamanho dos brinquedos; a velocidade, a duração e a recarga do turbo; a gravidade do salto
  LONGE = 3.6, PERTO = 1.7, SOBE = 2.8, PISO = 1.3, TETO = 26, LENTO = 3.5, RAPIDO = 10, VELOZ = 18 /* no modo Esporte */, GIRO = 1.7, CORRE = 7.6, DEGRAU = .24, FORTE = 4, ENCOLHE = .7, PULA = .35, SOBRA = 20, ALCANCE = 58; // até onde o avião vai: metros além da beirada da praça (por cima dos telhados) e do meio dela
const RODA = .4 * ESCALA, DECOLA = 6, FORTE_DEMAIS = 3.9, QUEDA = 9, DEITADO = 1.1, LEVANTA = .5, FICA = 300; // o avião no chão: altura das rodas, velocidade de decolar, descida que vira batida; a queda: gravidade, tempo caído e tempo de se endireitar; por quantos segundos espera onde pousou
const CARROS = { carro: { faz: carrinho, nome: 'carrinho' }, jipe: { faz: jipe, nome: 'jipe 4x4' }, fusca: { faz: fusca, nome: 'Fusca' } }, COMUM = { corre: CORRE, voa: VOA, degrau: DEGRAU, pulo: 3.3, mola: 300, freio: 10.5, curso: .1, tomba: .22, agarra: 1, forca: 7 }; // os três se dirigem igual; o jeito de cada um vem do seu arquivo
const DESVIOS = [.2, .4, .6, .8, 1, 1.2, 1.4, 1.55]; // o quanto o carrinho desvia, no máximo quase de lado, ao encostar em alguma coisa
const FREIO = 13, SOLTO = 4.2, VOLTEIA = 2.1; // m/s² do freio e de quem só tira o pé; o giro mais fechado, em rad/s, bem devagar
const ADERE = 11.5, PICO = .2, LARGA = .8, FRENTE = .4, LADO = .21, MEIA_GUIA = .1, EMBALA = 2.4; // o pneu: quanto segura (m/s²), com que ângulo segura mais e até onde o carro fica de lado; do meio do carro ao para-choque e à roda; meia guia; a velocidade de quem pula encostado nela
const lim = THREE.MathUtils.clamp, suave = THREE.MathUtils.smoothstep;
export const dentro = (area, x, z) => { let sim = false; for (let i = 0, j = area.length - 1; i < area.length; j = i++) { const [ax, az] = area[i], [bx, bz] = area[j]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) sim = !sim; } return sim; };

// mola de amortecedor, de pé, com 1 de altura: quem usa estica e encolhe pela escala
function mola(r, voltas = 4, fio = .009) { const c = new THREE.Curve(); c.getPoint = (k, v = new THREE.Vector3()) => v.set(Math.cos(k * voltas * 6.283) * r, k, Math.sin(k * voltas * 6.283) * r); return new THREE.TubeGeometry(c, voltas * 9, fio, 5); }
// As rodas são desenhadas depois do piso: ele é puxado uns pixels para a frente (praca.js) e comia o pé do pneu. E a mancha escura embaixo do carro, mais forte em cada roda, que o assenta no chão
const doPiso = new Map();
const adiantar = (o, k, pe = false) => { // uma cópia do material que, na conta de quem fica na frente, está k mais perto do olho. pe: só a metade de baixo da roda, para ela não furar o para-lama
  let c = doPiso.get(o.material); if (!c) { const m = o.material; c = m.clone(); c.transparent = true; c.onBeforeCompile = (sh, r) => { m.onBeforeCompile(sh, r); sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n { vec4 perto = projectionMatrix * vec4(mvPosition.xyz * (1. - ${k.toFixed(3)}${pe ? ' * (1. - smoothstep(-.05, -.02, (modelMatrix * vec4(position, 1.)).y - modelMatrix[3].y))' : ''}), 1.); gl_Position.z = perto.z / perto.w * gl_Position.w; }`); }; c.customProgramCacheKey = () => m.customProgramCacheKey() + 'perto' + k; doPiso.set(m, c); }
  o.material = c;
};
function assentado(m) {
  m.g.traverse(o => { if (o.isMesh && o.material.transparent) o.renderOrder = 3; }); // vidro e fogo, por cima de tudo
  for (const r of m.rodas) r.roda.traverse(o => { if (o.isMesh) { adiantar(o, .025, true); o.renderOrder = 1.7; } });
  const pos = [], uv = [], idx = [], larga = Math.max(...m.rodas.map(r => Math.abs(r.x))), quadro = (x, z, a, b) => { const n = pos.length / 3; for (const [i, k] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(x + i * a, 0, z + k * b); uv.push((i + 1) / 2, (k + 1) / 2); } idx.push(n, n + 2, n + 1, n, n + 3, n + 2); };
  quadro(0, 0, larga + .5, 1.12); quadro(0, 0, larga + .28, .9); for (const r of m.rodas) quadro(r.x, r.z, (r.larga || .1) * 1.9, r.raio * 1.8);
  const s = sombraMole(1, 1); s.geometry.dispose(); s.geometry = new THREE.BufferGeometry(); s.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); s.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); s.geometry.setIndex(idx); s.renderOrder = 1.65; s.castShadow = false; adiantar(s, .03); s.material.color.set(0); m.g.add(s); m.mancha = s; return m;
}
const esticar = (m, de, ate) => { m.position.y = de; m.scale.y = Math.max(.02, ate - de); };

// vagas: { aviao, carro, heli, jipe, fusca } ({ x, z } ou null; os de outras ruas têm também rumo e pronta(), que diz se a rua deles já está montada: antes disso não aparecem); altura(x, z): o chão de andar; livre(x, z): dá para uma pessoa passar; cabe(x, z): dá para o carrinho; eu(): o passeio; coreto: { x, z, raio, piso, eixo } (eixo: para onde olha a face da escada);
// coisas(): em que o avião bate (batidas.js); terreno(x, z): o chão fora da praça; predios(): as construções (alturas.js); olhos(): altura do olhar; ligado(): se os brinquedos estão em uso; aproximar(d): traz a câmera
// estrada(x, z): por onde o carrinho pode andar além da praça (as ruas já montadas)
// alcance: até quantos metros do meio da praça se voa, para qualquer lado; olhar(): para que rumo a câmera olha (o helicóptero vai para onde a alavanca aponta na tela); agua(x, z): se ali é rio
// bordas: as guias como barreira (rebaixos.js); sem elas (no 2D), o carrinho sobe a calçada
// ruaPronta(dono): se a rua (0 praça, 1 Rosário, 2 centro) já está montada, para as rampas e os loopings dela
// radio(): o que passa na praça: { passando, titulo, ouvir(sim) } (projetor.js; no 2D, mapa.js)
// no 2D (mapa-brinquedos.js): guia: outro jeito de dirigir; casas: as alturas das construções, já medidas; sobra: até onde o avião vai além da praça
export function brinquedos(area, casca, { vagas, centro, limites, altura, livre, cabe, fechado, derrubar, naPraca, coreto, coisas, terreno, predios, olhos, eu, teclas, ligado, aproximar, guia = null, casas = null, sobra = SOBRA, alcance = 0, olhar = null, agua = () => false, estrada = null, bordas = null, ruaPronta = null, radio = () => null, matriz = null }) {
  const lista = [['aviao', vagas.aviao, .4 * ESCALA], ['carro', vagas.carro, 0], ['heli', vagas.heli, PATIM * ESCALA], ['jipe', vagas.jipe, 0], ['fusca', vagas.fusca, 0]].filter(([, v]) => v).map(([qual, v, alto]) => { const tipo = CARROS[qual] ? 'carro' : qual, giro = v.rumo ?? Math.atan2(centro.x - v.x, centro.z - v.z), casa = new THREE.Vector3(v.x, altura(v.x, v.z) + alto, v.z); return { tipo, qual, nome: CARROS[qual]?.nome, jeito: COMUM, pronta: v.pronta || null, ali: !v.pronta, giro, casa, pos: casa.clone(), rumo: giro, m: null, mola: 0, vMola: 0, esterco: 0, s: null, ar: null, incl: 0, turbo: 0, carga: 1, chamas: [], r: tipo === 'carro' ? .6 : .8 }; });
  if (!lista.length) return { obstaculos: [], dentro: false, montar() {}, descer() {}, quadro() {} };
  const caixa = document.createElement('div'), acao = document.createElement('button'); caixa.className = 'vista-projetor voo-acao'; acao.type = 'button'; acao.className = 'chip principal'; caixa.append(acao); casca.aqui.append(caixa); caixa.hidden = true;
  const pistas = rampas({ ruas: ruaPronta ? RAMPAS_DE_RUA : [], pronta: ruaPronta || undefined, limites, livre, altura, naPraca, coreto, evitar: [{ x: coreto.x, z: coreto.z, r: coreto.raio + 2.5 }, ...Object.values(vagas).flat().filter(v => v && Number.isFinite(v.x)).map(v => ({ x: v.x, z: v.z, r: 2.6 }))] }), voltas = ruaPronta && loopings({ altura, pronta: ruaPronta }); // voltas: os loopings
  const salto = document.createElement('p'); salto.className = 'jogo-placar argolas-placar'; salto.setAttribute('role', 'status'); salto.hidden = true; casca.aqui.before(salto); let some = 0;
  const no2d = !!guia; guia ||= manche(casca, teclas); const ronco = motor(caixa); let entra = null, brilhos = null, em = null, modo = '', vel = 0, subida = 0, tomba = 0, t = 0, volta = null, k = 0, magia = 0, longe = 9; // em: o brinquedo em uso; k: 0 tamanho normal, 1 encolhido
  // tela deitada: onde o navegador deixa (Android), um toque deita e prende; no iPhone, basta virar o celular
  const deitar = document.createElement('button'), podeDeitar = matchMedia('(pointer: coarse)').matches && !!screen.orientation?.lock && !!document.fullscreenEnabled; let cheia = false;
  const toque = matchMedia('(pointer: coarse)').matches; deitar.type = 'button'; deitar.className = 'chip voo-deitar'; deitar.setAttribute('aria-label', 'Tela deitada'); deitar.hidden = true; caixa.append(deitar);
  const levantar = () => { if (!cheia) return; cheia = false; try { screen.orientation.unlock(); } catch { /* já solta */ } if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
  deitar.addEventListener('click', async () => { deitar.blur(); if (cheia) { levantar(); return; } try { await document.documentElement.requestFullscreen(); cheia = true; await screen.orientation.lock('landscape'); } catch { levantar(); } });
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) cheia = false; });
  // a câmera: presa, volta sozinha para trás do brinquedo; solta, fica no ângulo em que a pessoa a deixou e só acompanha. A escolha fica guardada no aparelho
  const bCamera = document.createElement('button'), SOLTA = 'praca-brinquedos-camera'; let solta = false; try { solta = localStorage.getItem(SOLTA) === '1'; } catch { /* sem guardar */ }
  bCamera.type = 'button'; bCamera.className = 'chip voo-camera'; bCamera.hidden = true; caixa.append(bCamera);
  const porCamera = () => { rotular(bCamera, 'olhar', solta ? 'Prender câmera' : 'Soltar câmera'); bCamera.setAttribute('aria-label', 'Câmera solta'); bCamera.setAttribute('aria-pressed', solta); bCamera.title = `${solta ? 'Prender' : 'Soltar'} câmera (C)`; }; porCamera();
  const trocarCamera = () => { solta = !solta; try { localStorage.setItem(SOLTA, solta ? '1' : '0'); } catch { /* sem guardar */ } porCamera(); dizer(solta ? 'Câmera solta: arraste e ela fica onde você deixar.' : 'Câmera presa: ela segue atrás de você.', 3); };
  bCamera.addEventListener('click', () => { bCamera.blur(); trocarCamera(); });
  addEventListener('keydown', ev => { if (ev.code !== 'KeyC' || no2d || !modo || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey || area.classList.contains('camera-solta') || ev.target.closest?.('input, textarea, select')) return; trocarCamera(); });
  // rádio: o som do que passa na praça, de qualquer lugar, e o motor quieto. A escolha fica guardada; sem nada passando, o motor volta e o rádio espera
  const bRadio = document.createElement('button'), RADIO = 'praca-brinquedos-radio'; let querRadio = false, noRadio = false; try { querRadio = localStorage.getItem(RADIO) === '1'; } catch { /* sem guardar */ }
  bRadio.type = 'button'; bRadio.className = 'chip voo-radio'; bRadio.hidden = true; bRadio.title = 'Rádio da praça (R)'; bRadio.setAttribute('aria-label', 'Rádio da praça'); bRadio.setAttribute('aria-pressed', querRadio); rotular(bRadio, 'radio', 'Rádio'); caixa.append(bRadio);
  const sintonizar = () => { const r = radio(), toca = querRadio && !!modo && modo !== 'volta' && !!r?.passando; if (toca === noRadio) return; noRadio = toca; r?.ouvir(toca); ronco.calar(toca); };
  const trocarRadio = () => { querRadio = !querRadio; try { localStorage.setItem(RADIO, querRadio ? '1' : '0'); } catch { /* sem guardar */ } bRadio.setAttribute('aria-pressed', querRadio); sintonizar(); dizer(!querRadio ? 'Rádio desligado.' : noRadio ? `No rádio: ${radio().titulo}` : 'Nada tocando na praça agora. O rádio começa quando entrar um vídeo.', 3); };
  bRadio.addEventListener('click', () => { bRadio.blur(); trocarRadio(); });
  addEventListener('keydown', ev => { if (ev.code !== 'KeyR' || bRadio.hidden || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey || area.classList.contains('camera-solta') || ev.target.closest?.('input, textarea, select')) return; trocarRadio(); });
  // modo Esporte: o avião corre quase o dobro e inclina mais nas curvas; liga e desliga no botão ou na tecla E
  const bEsporte = document.createElement('button'); let esporte = false; bEsporte.type = 'button'; bEsporte.className = 'chip voo-esporte'; bEsporte.title = 'Modo Esporte (E)'; bEsporte.setAttribute('aria-label', 'Modo Esporte'); bEsporte.hidden = true; rotular(bEsporte, 'raio', 'Esporte'); caixa.append(bEsporte);
  const porEsporte = sim => { esporte = sim; bEsporte.setAttribute('aria-pressed', sim); }; porEsporte(false);
  const trocarEsporte = () => { porEsporte(!esporte); if (esporte) ronco.turbo(); aproximar(distante()); dizer(esporte ? 'Modo Esporte: empurre tudo para voar rápido!' : 'Modo normal.'); };
  bEsporte.addEventListener('click', () => { bEsporte.blur(); trocarEsporte(); });
  addEventListener('keydown', ev => { if (!no2d || ev.code !== 'KeyE' || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey || modo !== 'voa' || area.classList.contains('camera-solta') || ev.target.closest?.('input, textarea, select')) return; trocarEsporte(); });
  const gas = v => { if (!no2d) guia.gas = v; }; let dica = 0; // o acelerador do avião (no 2D não há)
  const v3 = new THREE.Vector3(), semEscala = new THREE.Matrix4(), tamanhos = new WeakMap(), tamanho = g => { if (!tamanhos.has(g)) tamanhos.set(g, g.scale.x); g.scale.setScalar(tamanhos.get(g) * (1 - (1 - MENOR) * k)); };
  const desce = () => !curto() || em.onde === 'palco' || (em.onde === 'fora' && livre(em.pos.x, em.pos.z)); // dá para uma pessoa descer aqui? No telhado e nos quintais, não
  const maisPerto = p => { let b = null, m = Infinity; for (const q of lista) { if (!q.ali) continue; const d = Math.hypot(p.x - q.pos.x, p.z - q.pos.z); if (d < m && Math.abs(p.y - q.pos.y) < 2) { m = d; b = q; } } return [b, m]; };
  // o avião espera onde pousou (FICA segundos) para a pessoa subir de novo; depois, com ela longe, volta para a vaga
  const praVaga = q => { q.ficou = null; q.largado = 0; if (q.tipo === 'carro') { q.ar = null; q.s = null; } q.tombo = 0; q.solo = false; q.onde = ''; q.incl = 0; q.pos.copy(q.casa); q.rumo = q.giro; };
  // para que lado decolar da vaga: o caminho mais livre de árvores, postes e casas, de preferência para o meio da praça
  function rumoLivre(q) {
    const alvo = Math.atan2(centro.x - q.casa.x, centro.z - q.casa.z); let melhor = -Infinity, para = alvo;
    for (let i = -24; i <= 24; i++) {
      const g = alvo + i * .13, s = Math.sin(g), c = Math.cos(g); let d = .6;
      for (; d < 24; d += .4) { const ys = [Math.min(2.6, d * .4), Math.min(3.4, d * .65), Math.min(4.2, d * .85)]; if ([-.6, 0, .6].some(l => ys.some(h => { const y = q.casa.y + h, x = q.casa.x + s * d + c * l, z = q.casa.z + c * d - s * l; return bate(x, y, z, q.casa.y, true, false) !== null || casas.altura(x, z) > y - .5 || oitavado(x, z) < RT + .5; }))) break; }
      const nota = d + Math.cos(g - alvo) * 7; if (nota > melhor) { melhor = nota; para = g; }
    }
    return para;
  }
  function sair() { // do avião, ao lado da vaga; do carrinho ou do avião pousado, onde ele estiver (o carrinho volta sozinho para a vaga)
    const q = em, g = eu().grupo, voador = q.tipo !== 'carro', ar = voador && !espera_ && (!q.solo || !desce()), c = Math.cos(q.rumo), s = Math.sin(q.rumo), fica = voador && !ar && { onde: q.onde, incl: q.incl, tombo: tomba, falta: FICA }, [naPraca_, daqui] = q.mega || espera_ ? mega.chegada() : [q.pos.x + c * .7, q.pos.z - s * .7], x = ar ? q.casa.x - Math.cos(q.giro) * 1.5 : naPraca_, z = ar ? q.casa.z + Math.sin(q.giro) * 1.5 : daqui; q.mega = null;
    heli?.sair(); semTruque(q); q.vT = 0; q.emUso = false; modo = ''; em = entra = null; vel = subida = tomba = 0; q.s = q.ar = q.queda = null; q.solo = false; q.onde = ''; q.desce = 0; q.esterco = q.incl = q.turbo = 0; q.carga = 1; q.vai = undefined; for (const f of q.chamas) f.visible = false; pistas.mostrar(false); voltas?.mostrar(false); salto.hidden = true; if (ar) { q.vMola = -1.1; if (volta) ronco.pousou(); } volta = null; ronco.desligar(); levantar(); const rumo = q.rumo; if (fica) { q.ficou = { ...fica, x, z, rumo }; q.incl = fica.incl; q.tombo = fica.tombo; dizer(`O ${q.tipo === 'heli' ? 'helicóptero' : 'avião'} espera aqui por você.`, 4); } else praVaga(q); if (!voador) sumirMega(); guia.desligar(); area.classList.remove('voando'); eu().guiando = false; g.rotation.x = g.rotation.z = 0; eu().pular(x, z, rumo); eu().marcas(true); magia = 1; aproximar(longe); // a câmera volta à distância de antes
  }
  let pancada = 0 /* a força da batida deste quadro, para a câmera tremer */, ruas_ = '', sentido = null, prova = null; // na corrida (corrida.js): 'parado' na linha de largada, ou 'corre'
  acao.addEventListener('click', () => {
    acao.blur(); const voando = modo === 'voa' || modo === 'heli'; if (voando && em.queda) return; if (voando && em.solo && desce()) { sair(); return; }
    if (voando) {
      let alto = 0; const de = em.pos.clone(); const longe_ = de.distanceTo(em.casa); if (em.solo || longe_ > 40) for (let q = .06; q < .95; q += .02) { const x = de.x + (em.casa.x - de.x) * q, z = de.z + (em.casa.z - de.z) * q, topo = Math.max(casas.altura(x, z), terreno(x, z) || -Infinity, oitavado(x, z) <= RT ? vao(x, z, false)[0] : -Infinity) + .7; alto = Math.max(alto, (topo - Math.max(em.casa.y, de.y + (em.casa.y - de.y) * q ** 2.2)) / Math.sin(Math.PI * q)); } // de um telhado ou da rua de trás: passa por cima das casas
      em.solo = false; em.incl = 0; modo = 'volta'; guia.desligar(); volta = { t: 0, alto: Math.min(alto, 90), de, dura: 2.5 + Math.min(longe_, 50) / 11 + Math.max(0, longe_ - 50) / 40 + Math.max(0, Math.min(alto, 22)) / 14 }; return;
    }
    if (modo === 'dirige') { if (!em.loop) sair(); return; } if (modo || eu().sentado || eu().voando) return;
    const [q] = maisPerto(eu().posicao); if (q) subirEm(q);
  });
  function subirEm(q) {
    em = q; if (q.tipo === 'aviao' && !q.ficou) { casas.montar(60); q.giro = rumoLivre(q); } eu().pular(eu().posicao.x, eu().posicao.z, eu().rumo); const voa = q.tipo === 'aviao', paira = q.tipo === 'heli'; q.emUso = true; q.largado = 0; if (voa && !no2d) porEsporte(false); modo = 'entra'; entra = { t: 0, voa, paira, de: eu().posicao.clone(), g: eu().grupo.position.clone() }; vel = 0; area.classList.add('voando'); eu().marcas(false); eu().guiando = true; guia.ligar(voa || paira, paira); if (voa) gas(q.ficou ? 0 : .6); ronco.ligar(voa || paira, paira, q.qual); if (paira) ronco.tocar('corda'); if (q.tipo === 'carro') { pistas.mostrar(true); voltas?.mostrar(true); } longe = aproximar(distante());
  }
  // na tela deitada, que é baixa, a câmera chega mais perto: senão o brinquedo some no meio da praça
  const baixa = matchMedia('(orientation: landscape) and (max-height: 520px)'), distante = () => (em?.tipo === 'aviao' ? (esporte ? 5.6 : 4.7) : em?.tipo === 'heli' ? 4.3 : em?.qual === 'jipe' ? 3.9 : 3.4) * (baixa.matches ? .68 : 1); baixa.addEventListener('change', () => { if (modo) aproximar(distante()); });
  // o coreto para quem voa, com as medidas do modelo (modelos.js): dá para atravessar entre as colunas, por cima da grade e por baixo do rendilhado, ou passar por cima do telhado
  const RC = coreto.raio * .91, RT = coreto.raio * 1.13, FORRO = 4, oitavado = (x, z) => { let m = 0; for (let i = 0; i < 8; i++) { const a = coreto.eixo + i * Math.PI / 4; m = Math.max(m, (x - coreto.x) * Math.cos(a) + (z - coreto.z) * Math.sin(a)); } return m / Math.cos(Math.PI / 8); }; // a que distância do meio, contada até o canto do oitavado
  const colunas = Array.from({ length: 8 }, (_, i) => { const a = coreto.eixo + (i + .5) * Math.PI / 4; return { x: coreto.x + Math.cos(a) * RC, z: coreto.z + Math.sin(a) * RC }; });
  function vao(x, z, sob) { // entre que alturas o avião cabe aqui
    const r = oitavado(x, z), p = coreto.piso; if (r > RT + .5) return null;
    if (!sob) return [p + (r > RT * .6 ? 5.2 - (r / RT - .6) * 1.85 : 6.2 - r / RT * 1.7) + .55, Infinity];
    const beira = Math.abs(r - RC) < .75; return r > coreto.raio + .4 ? [-Infinity, p + 3.05] : [p + (beira ? 1.5 : .5), p + (beira ? 3.05 : 3.5)];
  }
  // ---------- o avião no chão: pousa em qualquer lugar livre, corre, para, decola de novo; e cai quando bate ----------
  casas ||= alturas({ limites, margem: SOBRA + 12, predios, alem: alcance ? [[centro.x - alcance, centro.z - alcance], [centro.x + alcance, centro.z + alcance]] : [] });
  const paraDentro = (x, z) => Math.atan2(centro.x - x, centro.z - z);
  const daBeirada = (x, z) => { let m = Infinity; limites.forEach(([ax, az], i) => { const [bx, bz] = limites[(i + 1) % limites.length], dx = bx - ax, dz = bz - az, q = lim(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); m = Math.min(m, Math.hypot(x - ax - dx * q, z - az - dz * q)); }); return m; };
  const longeDemais = (x, z) => { const d = Math.hypot(x - centro.x, z - centro.z); return alcance ? d > alcance : d > ALCANCE || (!dentro(limites, x, z) && daBeirada(x, z) > sobra); };
  const bate = batidas({ coisas, cabe, colunas, coreto }), dizer = (texto, s = 2.5) => { salto.textContent = texto; salto.hidden = false; some = s; };
  const noPalco = (x, z) => Math.hypot(x - coreto.x, z - coreto.z) < coreto.raio + .9, deCasa = (x, z) => !!em && Math.hypot(x - em.casa.x, z - em.casa.z) < 1.1;
  const pista = (x, z) => Number.isFinite(altura(x, z)) && !noPalco(x, z) && dentro(limites, x, z) && !fechado(x, z) && (cabe(x, z) || deCasa(x, z)); // dá para o avião ficar no chão aqui
  // em que o avião pode se apoiar aqui, para quem está na altura y: { h: a altura, q: 'praca', 'palco' (o piso do coreto), 'cobertura' (o telhado dele), 'telhado', 'fora' (ruas e quintais além da praça) ou 'parede' }
  const liso = (x, z, t) => { let s = t, n = 1; for (const [dx, dz] of [[.2, .2], [-.2, .2], [.2, -.2], [-.2, -.2]]) { const h = casas.altura(x + dx, z + dz); if (Math.abs(h - t) < .8) { s += h; n++; } } return s / n; }; // o mapa é de quadradinhos: a média tira os degraus
  function apoio(x, z, y, sob) {
    const tabua = mega?.piso(x, z, y); if (tabua) return { h: tabua.h, q: 'telhado' }; // em cima da megarrampa
    const r = oitavado(x, z), a = altura(x, z); if (r <= RT && !sob) return { h: vao(x, z, false)[0] - .43, q: 'cobertura' }; if (r < coreto.raio && Number.isFinite(a)) return { h: a, q: 'palco' };
    const aqui = dentro(limites, x, z), fora = terreno(x, z), chao = Number.isFinite(a) ? a : !aqui && Number.isFinite(fora) ? fora : (em || lista[0]).casa.y, t = casas.altura(x, z);
    if (t > chao + .3 && y > t - .5) { const nome = casas.nome(x, z); return { h: liso(x, z, t), q: nome === 'na árvore' ? 'parede' /* copa não é lugar de pousar */ : nome === 'na ponte' ? 'fora' : 'telhado' }; } return { h: chao, q: !aqui ? (agua(x, z) ? 'parede' : 'fora') : Number.isFinite(a) ? 'praca' : 'parede' };
  }
  const serve = (x, z, ap) => ap.q === 'praca' ? pista(x, z) : ap.q === 'palco' ? cabe(x, z) && oitavado(x, z) < RC - .35 : ap.q !== 'parede';
  const ladeira = (s, c) => { const { pos } = em, h = (dx, dz) => apoio(pos.x + dx, pos.z + dz, pos.y + .3, em.sob).h, meio = h(0, 0), d = (dx, dz) => { const v = h(dx, dz) - meio; return Math.abs(v) < .5 ? v : 0; }; return [(d(s * .35, c * .35) - d(-s * .35, -c * .35)) / .7, (d(c * .35, -s * .35) - d(-c * .35, s * .35)) / .7]; }; // quanto o chão sobe para a frente e para o lado
  const faixa = (x, z) => { const v = vao(x, z, em.sob); if (!v || !(em.desce > 0)) return v; if (!em.sob) return [v[0] - .43 + RODA - .06, v[1]]; return oitavado(x, z) < RC - .75 ? [coreto.piso + RODA - .06, v[1]] : v; }; // descendo sem acelerar, o coreto também é pista
  const curto = () => !!em.onde && em.onde !== 'praca'; // pouco espaço: decola quase parado
  const decolar = () => { if (curto() || em.parado > 1.6) { vel = Math.max(vel, 3.5); subida = 2.6; } em.desce = 0; em.solo = false; em.sobeSo = no2d ? 1.1 : 2.4; /* o acelerador já está ligado: passa por cima das árvores e das casas antes de a pessoa pegar o manche */ em.imune = 1.4; em.recem = 3; subida = Math.max(subida, 1.5); };
  function cair(coisa) { semTruque(em); gas(0); // coisa: 'na árvore'...; '' é uma batida qualquer
    const { pos } = em, s = Math.sin(em.rumo), c = Math.cos(em.rumo), bx = pos.x - s * .9, bz = pos.z - c * .9; let ate = null; const longe_ = alcance && Math.hypot(pos.x - centro.x, pos.z - centro.z) > 75, cabeAqui = longe_ ? (x, z) => { const a = apoio(x, z, 999, false); return a.q === 'fora' && casas.altura(x, z) < a.h + .3; } : pista; // cai no lugar livre mais perto, um pouco para trás; longe da praça, no pasto ou na rua dali
    for (let r = 0; r < 60 && !ate; r += r < 12 ? .5 : 1.5) for (let i = 0; i < 14; i++) { const a = em.rumo + Math.PI + i * .449, x = bx + Math.sin(a) * r, z = bz + Math.cos(a) * r; if (cabeAqui(x, z) && cabeAqui(x + .7, z) && cabeAqui(x - .7, z) && cabeAqui(x, z + .7) && cabeAqui(x, z - .7)) { ate = [x, z]; break; } if (!r) break; }
    ate ||= [em.casa.x, em.casa.z]; const solo_ = altura(...ate), y = (Number.isFinite(solo_) ? solo_ : terreno(...ate)) + RODA, anda = Math.max(.35, Math.hypot(ate[0] - pos.x, ate[1] - pos.z) / 7), P = 1 / 60;
    const alturas = [pos.y]; for (let h = pos.y, v = pos.y - y < 1 ? 3 : 1.6, u = P; u < 12 && (u < anda || h > y); u += P) { const k = Math.min(1, u / anda), t = k < 1 ? casas.altura(pos.x + (ate[0] - pos.x) * k, pos.z + (ate[1] - pos.z) * k) + .2 : -Infinity; v -= QUEDA * P; h += v * P; if (k > .15 && h < t && t - h < 1.5) { h = t; v = Math.max(v, .6); } /* escorrega pelo telhado */ const g = k < 1 ? altura(pos.x + (ate[0] - pos.x) * k, pos.z + (ate[1] - pos.z) * k) : NaN; h = Math.max(h, Number.isFinite(g) ? g + RODA : longe_ ? terreno(pos.x + (ate[0] - pos.x) * k, pos.z + (ate[1] - pos.z) * k) + RODA : y); /* e pelos degraus do caminho */ alturas.push(h); } const T = (alturas.length - 1) * P;
    em.queda = { t: 0, T, anda, alturas, de: pos.clone(), ate: new THREE.Vector3(ate[0], y, ate[1]), voltas: Math.max(1, Math.round(T * .9)) * (tomba > 0 ? 1 : -1), tomba, bateu: false }; em.solo = false; em.lemes = null; ronco.bateu(Math.max(4, vel)); pos_.copy(pos); fumo.soltar(pos_, .8); vel = subida = 0;
    dizer(coisa ? `Bateu ${coisa}!` : 'Bateu!');
  }
  // ---------- os truques: a pirueta e o looping do avião, a pirueta do helicóptero, o pulo e a cambalhota do carrinho ----------
  // eixo: 'rola' (de lado) ou 'laco' (de frente); a volta é só do brinquedo: a câmera e o rumo ficam. No looping o avião sobe e desce de verdade
  const truque = (q, eixo, lado, dura) => { q.truque = { eixo, lado, dura, t: 0, k: 0 }; };
  const semTruque = q => { q.truque = q.loop = null; q.rola = q.laco = 0; };
  function girarTruque(q, dt) { const u = q.truque; if (!u) return; u.t += dt; const k = u.k = Math.min(1, u.t / u.dura); q[u.eixo] = u.lado * Math.PI * 2 * (u.liso ? k : k * k * (3 - 2 * k)); if (k >= 1) semTruque(q); }
  let seguidas = 0, folego = 0; const aplauso = nome => { seguidas = folego > 0 ? seguidas + 1 : 1; folego = 4; dizer(seguidas > 1 ? `${nome}! ${seguidas} seguidas!` : `${nome}!`, 2); }; // um truque atrás do outro soma
  const pos_ = new THREE.Vector3(); let fumo = null, borracha = null, avisou = false;
  function despencar(dt) { // gira caindo, quica, fica um instante de lado e se endireita, pronto para outra
    const q = em.queda, { pos } = em; q.t += dt; ronco.quadro(dt, 0, false); vel = subida = 0;
    if (q.t < q.T) { const k = q.t / q.T, i = Math.min(q.alturas.length - 2, Math.floor(q.t * 60)), r = q.t * 60 - i; pos.lerpVectors(q.de, q.ate, Math.min(1, q.t / q.anda)); pos.y = q.alturas[i] + (q.alturas[i + 1] - q.alturas[i]) * Math.min(1, r); tomba = q.tomba * (1 - k) + (q.voltas * Math.PI * 2 + .5) * k; em.incl = -Math.min(1, k * 1.6) * .9; return; }
    if (!q.bateu) { q.bateu = true; ronco.bateu(6); em.vMola = -1.4; fumo.soltar(pos_.copy(q.ate).setY(q.ate.y - .15), 1.3); }
    const u = q.t - q.T, volta_ = suave(u, DEITADO, DEITADO + LEVANTA); pos.copy(q.ate); pos.y += Math.abs(Math.sin(u * 9)) * .35 * Math.exp(-u * 5) + .1 * (1 - volta_);
    tomba = .5 * (1 - volta_); em.incl = -(.9 * Math.exp(-u * 8) + .2) * (1 - volta_);
    if (u > DEITADO + LEVANTA) { em.queda = null; em.incl = tomba = 0; em.solo = true; em.onde = dentro(limites, pos.x, pos.z) ? 'praca' : 'fora'; dizer(no2d ? 'Empurre a alavanca para decolar de novo.' : 'Suba o acelerador para decolar de novo.', 4); }
  }
  // o que a pessoa manda, já na língua do avião e do carrinho; no 2D vem pronto
  function comandos(soTela, dt) {
    const L = guia.ler(soTela); if (no2d) return L; const g = em.guarda ||= { re: false, lado: 0, leme: 0 };
    if (em.tipo === 'aviao') { // manche e acelerador; a ponta do acelerador é o Esporte, sem degrau: a velocidade cresce por igual até VELOZ
      const v = guia.gas; pilotar(L, v); if (v > ESPORTE !== esporte && (v > ESPORTE || v < ESPORTE - .06)) { porEsporte(!esporte); if (esporte) ronco.turbo(); aproximar(distante()); }
      const quer = v <= ESPORTE ? LENTO + (RAPIDO - LENTO) * v / ESPORTE : RAPIDO + (VELOZ - RAPIDO) * (v - ESPORTE) / (1 - ESPORTE); L.acelera = v ? (quer - LENTO) / ((esporte ? VELOZ : RAPIDO) - LENTO) : 0; return L;
    }
    // o volante é do carro: para a frente é sempre reto, e o quanto a alavanca vai para o lado é o quanto ele vira (pela câmera, que chega atrasada na curva, ele voltava sozinho e serpenteava). Só com a câmera virada para outro lado vale a direção da tela
    const torta = Math.abs(Math.atan2(Math.sin(olhar() - em.rumo), Math.cos(olhar() - em.rumo))); g.tela = torta > (g.tela ? .5 : 1.3);
    apontar(L, em.rumo, g.tela ? olhar() : em.rumo, g, { ganho: .9, entra: 2.45, sai: 1.9 }); L.vira = Math.sign(L.vira) * Math.abs(L.vira) ** 1.3; /* perto do meio, manso */ L.turbo = L.cima; L.re = g.re; L.acelera = g.re ? 0 : L.forca; if (vel < -.1) L.vira = -L.vira; // de ré, a direção é ao contrário
    if (L.baixo) { L.re = true; L.acelera = 0; L.vira = -L.x * L.forca; } return L;
  }
  function rolar(dt, L) {
    const { pos } = em, corre = L.acelera ? 8.5 : 0; vel += (corre - vel) * Math.min(1, dt * (corre ? 1.8 : curto() ? 4 : 1.5)); if (!corre && vel < .08) vel = 0;
    em.rumo += lim(L.vira, -1, 1) * 1.8 * dt * Math.min(1, vel / 1.5); subida = 0; const [sobe_, lado_] = curto() ? ladeira(Math.sin(em.rumo), Math.cos(em.rumo)) : [0, 0], e8 = Math.min(1, dt * 8); tomba += (Math.atan(lado_) - tomba) * e8; em.incl += (Math.atan(sobe_) - em.incl) * e8; em.lemes = [L.vira, L.sobe]; ronco.quadro(dt, vel, L.acelera);
    if (corre && vel < 3) { // sem pista na frente, o bico procura sozinho o lado mais comprido
      const vao_ = g => { const s = Math.sin(g), c = Math.cos(g); let d = .3;
        if (em.onde === 'palco') { for (const o of [...colunas, ...coisas().telao]) { const ox = o.x - pos.x, oz = o.z - pos.z; if (ox * s + oz * c > 0 && Math.abs(ox * c - oz * s) < .85) return 1; } return 7; } // entre as colunas
        if (curto()) { while (d < 7 && Math.max(casas.altura(pos.x + s * d, pos.z + c * d), em.onde === 'fora' && noPalco(pos.x + s * d, pos.z + c * d) ? Infinity : -Infinity) < pos.y + d * .5) d += .3; return d; } // sem parede na subida
        while (d < 7 && pista(pos.x + s * d, pos.z + c * d)) d += .3; return d; };
      if (em.livre === undefined || em.livre < 5 || vao_(em.rumo) < 2.5) { let melhor = -1, para = em.rumo; for (let i = 0; i < 24; i++) { const g = em.rumo + i * Math.PI / 12, d = vao_(g) + Math.cos(g - em.rumo) * .5; if (d > melhor) { melhor = d; para = g; } } em.livre = melhor; em.para = para; }
      const f = Math.atan2(Math.sin(em.para - em.rumo), Math.cos(em.para - em.rumo)); if (Math.abs(f) > .05 && vao_(em.rumo) < 5) { em.rumo += lim(f, -dt * 4, dt * 4); if (Math.abs(f) > .5) vel = Math.min(vel, .4); }
    } else em.livre = undefined;
    const n = Math.max(1, Math.ceil(vel * dt / .1)), p = vel * dt / n, s = Math.sin(em.rumo) * p, c = Math.cos(em.rumo) * p;
    for (let i = 0; i < n; i++) {
      const x = pos.x + s, z = pos.z + c, ap = apoio(x, z, pos.y, em.sob), h = ap.h + RODA;
      if ((em.onde === 'telhado' || em.onde === 'cobertura' || em.onde === 'fora') && h < pos.y - DEGRAU - .1) { em.solo = false; em.desce = 0; em.imune = .7; em.recem = 1; pos.x = x; pos.z = z; return; } // passou da beirada: sai planando
      if ((!serve(x, z, ap) && serve(pos.x, pos.z, apoio(pos.x, pos.z, pos.y, em.sob))) || !(Math.abs(h - pos.y) <= DEGRAU + .1)) { if (vel > 5) { cair(''); return; } if (vel > 1) ronco.bateu(vel); vel = 0; break; }
      pos.set(x, h, z); em.onde = ap.q;
    }
    if (vel > 3 && (em.onde === 'praca' || em.onde === 'palco') && derrubar(pos.x + Math.sin(em.rumo) * .4, pos.z + Math.cos(em.rumo) * .4, .6, Math.sin(em.rumo) * vel, Math.cos(em.rumo) * vel, eu().posicao)) { cair('em alguém'); return; }
    em.parado = L.acelera && (curto() || vel < .6) ? (em.parado || 0) + dt : 0; // num canto apertado, sem espaço para correr: sobe assim mesmo
    if (curto() ? L.acelera && (vel > 1.6 || em.parado > 1.6) : em.parado > 1.6 || vel > DECOLA || (vel > DECOLA * .75 && L.sobe > .2)) decolar();
  }
  const tetoEm = (x, z) => Math.max((em || lista[0]).casa.y, terreno(x, z) || -Infinity) + TETO; // por cima dos morros, o teto sobe junto
  // ---------- o segredo da Matriz (megarampa.js) ----------
  const mega = matriz && !no2d ? megaRampa({ igreja: matriz, altura, telhado: (x, z) => casas.altura(x, z) }) : null, bMega = document.createElement('button'); let cena_ = null, revela = 0, pes_ = [], espera_ = false; /* espera_: o helicóptero fica pousado na rampa */ // revela: por quanto tempo ainda se olha para a rampa que nasceu
  bMega.type = 'button'; bMega.className = 'chip voo-mega'; bMega.title = 'Megarrampa (M)'; bMega.hidden = true; caixa.append(bMega);
  const podeMega = () => !!mega?.pronta && !prova && (modo === 'heli' || (modo === 'dirige' && !em.loop && (!em.mega || mega.espera(em.mega))));
  function girou() { // um truque de helicóptero: valeu para o segredo?
    const n = mega?.truque(em.pos) || 0; if (!n) return; if (n < TRUQUES) { if (n > 3) dizer(`${n} de ${TRUQUES}… o telhado da Matriz está tremendo!`, 4); return; }
    revela = 3; casas.montar(); coisas().obstaculos?.push(...(pes_ = mega.erguer(cena_))); { const q = lista.find(b => b.qual === 'carro'), [a, b] = mega.vaga(); if (q?.m && heli.ima.leva?.q !== q) { praVaga(q); q.pos.set(a, mega.ALTO + .03, b); q.rumo = mega.rumo; q.largado = Infinity; } } // o carrinho já espera lá em cima
    const [x, z] = mega.ponta(); for (const p of [em.pos, v3.set(x, 6, z)]) { heli.festejar(p); fumo.soltar(pos_.copy(p), 1.6); } ronco.tocar('largou'); ronco.tocar('boing'); dizer(`A MEGARRAMPA apareceu! Pouse nela ou toque em Saltar${toque ? '' : ' (M)'}.`, 12);
  }
  const naTabua = q => mega?.piso(q.pos.x, q.pos.z, q.pos.y) || null;
  function sumirMega() { // saiu do carrinho: a rampa se recolhe, e o que ficou nela volta para a vaga
    if (!mega?.pronta) return; for (const q of lista) if (q !== em && naTabua(q)) praVaga(q); mega.sumir(); const o = coisas().obstaculos; for (const p of pes_) { const i = o?.indexOf(p) ?? -1; if (i >= 0) o.splice(i, 1); } pes_ = []; revela = 0; dizer('A megarrampa se recolheu. O segredo continua lá em cima…', 5);
  }
  function irParaMega() {
    let de = null;
    if (!podeMega()) return; if (modo === 'heli') { const q = lista.find(b => b.qual === 'carro'), era = cheia; if (!q?.m) return; cheia = false; espera_ = em.solo && !!naTabua(em); sair(); espera_ = false; cheia = era; /* a tela deitada continua */ if (naTabua(q)?.plana) de = q.pos.clone(); praVaga(q); subirEm(q); entra = null; modo = 'dirige'; k = 1; }
    semTruque(em); const outra = em.mega ? 1 - em.mega.n : 0; em.mega = mega.lugar(de, outra); em.ar = em.s = null; em.subiu = false; vel = em.turbo = em.deriva = em.esterco = em.preso = 0; em.carga = 1; borracha?.soltar(); if (em.mega.n) dizer(`Rampa do Céu: ${toque ? 'acelere' : 'seta para cima'} e segure! Com turbo, mais alto ainda.`, 7); else dizer(toque ? 'Acelere para descer! O turbo na descida leva bem mais alto.' : 'Seta para cima: descer! Espaço na descida: turbo, que leva bem mais alto.', 7);
  }
  bMega.addEventListener('click', () => { bMega.blur(); irParaMega(); });
  addEventListener('keydown', ev => { if (ev.code !== 'KeyM' || !podeMega() || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey || area.classList.contains('camera-solta') || ev.target.closest?.('input, textarea, select')) return; irParaMega(); });
  function naMega(dt, soTela) { // a rampa leva o carro; no ar, o peso. Perto do chão, volta a ser um salto comum
    const m = em.mega, L = comandos(soTela, dt), era = m.voa; if (L.turbo && em.carga >= 1 && !m.voa) { em.carga = 0; m.turbo = true; em.turbo = TURBO; ronco.turbo(); } guia.carga(m.turbo ? 1 : em.carga, m.turbo);
    if (m.voa && L.truque && !em.truque) { const deLado = Math.abs(L.vira) > .3; truque(em, deLado ? 'rola' : 'laco', deLado ? -Math.sign(L.vira) : L.re ? 1 : -1, .62); m.truques++; ronco.tocar('boing'); }
    const caiu = mega.andar(m, dt, { anda: L.acelera, re: L.re, vira: L.vira }, em.pos); vel = m.v; em.esterco += (L.vira - em.esterco) * Math.min(1, dt * 7); em.rumo = em.vai = mega.rumo + em.esterco * .12; em.incl = m.incl; subida = tomba = 0; pancada = 0; em.desliza = 0; em.patina = false; for (const f of em.chamas) { f.visible = m.turbo; f.scale.set(1, 1, .8 + Math.random() * .7); }
    if (m.voa && !era) { ronco.turbo(); if (toque) navigator.vibrate?.(40); dizer(toque ? 'Pulo: cambalhota!' : 'Q: cambalhota!', 1.6); }
    ronco.quadro(dt, vel, L.acelera || m.turbo, 0); ronco.pneu(0, 0); if (dt > 0) molejo(em, dt, 0, 0); if (!caiu) return;
    const [x, z] = mega.ponta(m); em.mega = null; em.turbo = 0; vel = Math.min(vel, 10); em.ar = { vy: Math.max(-11, m.vy) /* para não quicar demais */, x, z, t: m.t, pulo: true, salto: true, mega: d => { const n = m.truques; heli.festejar(em.pos); fumo.soltar(pos_.copy(em.pos), 1.5); ronco.tocar('largou'); if (toque) navigator.vibrate?.(60); dizer(`MEGASSALTO${m.turbo ? ' TURBO' : ''} de ${Math.round(d)} m, a ${Math.round(m.topo)} m de altura${n ? `, com ${n} ${n > 1 ? 'cambalhotas' : 'cambalhota'}` : ''}!`, 8); } };
  }
  const heli = vagas.heli ? vooDoHelicoptero({ girou, rampa: p => mega?.piso(p.x, p.z, p.y + .3) || null, escala: ESCALA, tetoEm, olhar, toque, apoio, serve, ladeira, vao, bate, casas, longeDemais, paraDentro, pista, coreto, forro: FORRO, centro, limites, dizer, ronco, fumo: () => fumo, guia, truque, aplauso, carros: () => lista.filter(q => q.tipo === 'carro' && q.ali), praVaga, altura, estrada, casca, caixa, area }) : null; // helicoptero.js
  function voar(dt, soTela) {
    casas.montar(4); if (dica > 0 && (dica -= dt) <= 0) dizer(toque ? 'Dois toques no manche: pirueta! Para pousar, baixe o acelerador.' : 'Q: pirueta! Para pousar, baixe o acelerador.', 5);
    if (em.queda) { despencar(dt); return; } const L = comandos(soTela, dt); if (em.solo) { rolar(dt, L); return; }
    const { pos, casa } = em; let vira = L.vira; em.imune = Math.max(0, (em.imune || 0) - dt); em.sobeSo = Math.max(0, (em.sobeSo || 0) - dt); em.recem = Math.max(0, (em.recem || 0) - dt); em.incl *= 1 - Math.min(1, dt * 6); em.desce = L.acelera ? 0 : L.sobe < -.15 ? 1.2 : Math.max(0, (em.desce || 0) - dt); /* quer pousar */ if (em.sobeSo) L.sobe = Math.max(L.sobe, em.sobeSo > 1.1 ? .95 : .65); if (em.sobeSo && !no2d) L.acelera = Math.min(L.acelera, .4); // acabou de decolar: ganha altura sozinho
    const adiante = Math.max(9, vel * .85), fx = pos.x + Math.sin(em.rumo) * adiante, fz = pos.z + Math.cos(em.rumo) * adiante;
    if (longeDemais(fx, fz) || longeDemais(pos.x, pos.z) || (em.recem && casas.altura(fx, fz) > pos.y)) { const q = paraDentro(pos.x, pos.z) - em.rumo; vira = lim(Math.atan2(Math.sin(q), Math.cos(q)) * 2, -1.5, 1.5); if (casas.altura(fx, fz) + 1 > pos.y) L.sobe = Math.max(L.sobe, .6); } // longe demais, ou mal decolou de frente para uma parede: vira sozinho para a praça
    const noAlvo = em.desce > 0 && Math.hypot(pos.x - coreto.x, pos.z - coreto.z) < coreto.raio + 3; vel = Math.max(noAlvo ? 2.1 : 2.6, vel + ((L.acelera ? LENTO + ((esporte ? VELOZ : RAPIDO) - LENTO) * L.acelera : noAlvo ? 2.1 : LENTO) - subida * .35 - vel) * Math.min(1, dt * (esporte && L.acelera ? 1.9 : noAlvo ? 2.2 : 1.2))); // subir gasta velocidade, descer ganha
    if (L.truque && !em.truque && !em.sob) { // puxando para cima, looping; senão, pirueta para o lado da curva, que também desvia
      const cima = L.sobe > .3 && pos.y - casa.y > 2; if (cima) { truque(em, 'laco', -1, 1.35); em.truque.liso = true; em.truque.vel = Math.max(8, vel); } else truque(em, 'rola', -Math.sign(vira) || 1, .85); em.truque.desvia = Math.abs(vira) > .2 ? Math.sign(vira) * 4 : 0; vel += cima ? 0 : 3; ronco.turbo(); aplauso(cima ? 'Looping' : 'Pirueta'); }
    { const mT = esporte ? 95 : 62, fT = esporte ? 11.5 : 9, n = Math.max(1, Math.ceil(dt / .012)), h = dt / n, alvo = -lim(vira, -1.3, 1.3) * (esporte ? .85 : .6); em.vT ??= 0; for (let i = 0; i < n; i++) { em.vT += ((alvo - tomba) * mT - em.vT * fT) * h; tomba += em.vT * h; } } /* a asa é de mola: passa um pouco do ponto e volta */ em.rumo += -tomba / .6 * GIRO * dt * Math.min(1.4, vel / 4); // primeiro a asa inclina, e é a inclinação que faz a curva
    em.lemes = [vira, L.sobe]; ronco.quadro(dt, vel, L.acelera);
    // no coreto: quem vem abaixo do forro atravessa, quem vem acima passa por cima do telhado. O avião se ajeita na altura do vão um segundo antes
    const s = Math.sin(em.rumo), c = Math.cos(em.rumo), agora = vao(pos.x, pos.z, true); if (!agora) em.sob = pos.y < coreto.piso + FORRO + .3;
    let baixo = -Infinity, alto = Infinity, aperto = 0; const noPiso = em.desce > 0 && em.sob && oitavado(pos.x, pos.z) < RC - .75; for (let k = 0; k <= (noPiso ? 0 : 10); k++) { const v = faixa(pos.x + s * vel * k * .1, pos.z + c * vel * k * .1); if (!v) continue; baixo = Math.max(baixo, v[0]); alto = Math.min(alto, v[1]); aperto = Math.max(aperto, (Math.max(v[0] - pos.y, pos.y - v[1], 0)) / Math.max(.15, k * .1)); }
    em.noCoreto = em.sob && Math.hypot(pos.x - coreto.x, pos.z - coreto.z) < coreto.raio + 5; const falta = lim(5 / Math.max(5, aperto), .3, 1); // longe demais da altura certa: chega mais devagar
    let lado = 0; if (em.sob) for (const o of colunas) { const ox = o.x - pos.x, oz = o.z - pos.z, frente = ox * s + oz * c, l = ox * c - oz * s; if (frente > -.4 && frente < 3 && Math.abs(l) < .85 && Math.abs(l) > .2 /* bem no meio da coluna não tem ajuda: bate */) { const q = -(Math.sign(l) || 1) * Math.min(6, (.85 - Math.abs(l)) / Math.max(.12, frente / vel)); if (Math.abs(q) > Math.abs(lado)) lado = q; } } // uma coluna na frente: escorrega para o lado do vão
    const volta_ = em.truque?.eixo === 'laco' ? em.truque.k * Math.PI * 2 : 0, reto = volta_ ? Math.cos(volta_) * em.truque.vel / Math.max(1, vel) : 1; if (em.truque?.desvia && !volta_) lado += em.truque.desvia * Math.sin(Math.PI * em.truque.k);
    const nx = pos.x + (s * vel * falta * reto + c * lado) * dt, nz = pos.z + (c * vel * falta * reto - s * lado) * dt, ap = apoio(nx, nz, pos.y, em.sob), chao = ap.h, naPista = ap.q === 'praca';
    // perto do chão: onde está livre dá para descer até encostar; sem acelerar, ele não desce em cima de banco, canteiro ou cerquinha
    const roda = chao + RODA, perto_ = Math.hypot(nx - coreto.x, nz - coreto.z) < coreto.raio + 1 && !(em.desce > 0 && (ap.q === 'palco' || ap.q === 'cobertura')), livreAte = d => pista(nx + s * d, nz + c * d), limpo = ap.q !== 'parede', pousa = limpo && (L.acelera || (!naPista && serve(nx, nz, ap)) || (pos.y > roda + 1.6 ? true : livreAte(0) && livreAte(.5) && livreAte(vel * .45)));
    // indo para os morros, ele levanta o bico sozinho e passa por cima das casas e das árvores; descendo de propósito, ou por cima das ruas, não
    let morro = -Infinity; if (alcance && !(em.desce > 0) && Math.hypot(nx - centro.x, nz - centro.z) > 45 && !estrada?.(nx, nz)) for (const d of [0, 8, 18, 30]) { const x = nx + s * d, z = nz + c * d, h = Math.max(terreno(x, z), casas.altura(x, z)); if (h > casa.y + 4) morro = Math.max(morro, h + 2.2); }
    const minimo = Math.max(morro, perto_ ? -Infinity : pousa ? roda - .4 : limpo ? roda + .85 : chao + PISO, baixo), teto = Math.max(tetoEm(nx, nz), morro), maximo = Math.min(teto, alto), pressa = Number.isFinite(baixo) || Number.isFinite(alto) ? 9 : 5;
    let quer = L.sobe * 5.5; if (pos.y < minimo) quer = Math.max(quer, Math.min(9, Math.max(aperto * 1.3, (minimo - pos.y) * 3))); else if (pos.y > maximo) quer = Math.min(quer, -Math.min(9, Math.max(aperto * 1.3, (pos.y - maximo) * 3))); else if (quer < 0) quer = Math.max(quer, pousa && L.acelera ? (no2d ? quer : -(1.2 + Math.max(0, pos.y - roda) * 1.6)) /* rente ao chão, amacia: descer com motor também pousa */ : pousa ? -(1 + Math.max(0, pos.y - roda) * 2.4) + (naPista || pos.y > roda + 2 ? 0 : Math.max(0, vel * ladeira(s, c)[0])) /* telhado subindo na frente: levanta o bico */ : (minimo - pos.y) * 2); else if (quer > 0) quer = Math.min(quer, Math.max(0, maximo - pos.y) * 2);
    if (volta_) { quer = Math.sin(volta_) * em.truque.vel; if (pos.y > maximo) quer = Math.min(quer, 0); if (pos.y < minimo) quer = Math.max(quer, 1); }
    subida += (quer - subida) * Math.min(1, volta_ ? 1 : dt * pressa); const aqui = faixa(nx, nz) || [-Infinity, teto]; pos.set(nx, lim(pos.y + subida * dt, aqui[0], aqui[1]), nz); // a última palavra é do vão: não entra na madeira nem no telhado
    const teto_ = casas.altura(nx + s * .3, nz + c * .3); if (pos.y < teto_ - .5) { cair(casas.nome(nx + s * .3, nz + c * .3)); return; } // de frente, na parede; por cima, é pouso (mais abaixo)
    if (!em.imune) { // bateu em alguma coisa? olha o caminho inteiro deste quadro, para não atravessar um tronco em celular lento
      const m = Math.max(1, Math.ceil(vel * dt / .2)); for (let i = 1; i <= m; i++) { const d = .25 - vel * dt * (1 - i / m), x = pos.x + s * d, z = pos.z + c * d, h = altura(x, z), o = bate(x, pos.y, z, Number.isFinite(h) ? h : -Infinity, em.sob, L.acelera && naPista && !perto_ && !deCasa(x, z)); if (o !== null) { cair(o); return; } }
      if (pos.y < roda + 1.55 && (naPista || ap.q === 'palco') && derrubar(pos.x + s * .3, pos.z + c * .3, .5, s * vel, c * vel, eu().posicao)) { cair('em alguém'); return; }
    }
    if (limpo && !perto_ && pos.y <= roda) { // encostou no chão
      pos.y = roda; if (em.imune && subida >= 0) return; if (subida - (naPista ? 0 : vel * ladeira(s, c)[0]) < -(naPista || L.acelera ? FORTE_DEMAIS : 6)) { cair(ap.q === 'telhado' ? 'no telhado' : ap.q === 'cobertura' ? 'no coreto' : 'no chão'); return; }
      if (!serve(nx, nz, ap)) { if (L.acelera && no2d) { cair(''); return; } subida = 2.2; return; } /* sem acelerar, ele se ergue por cima do canteiro */ gas(0); em.solo = true; em.onde = ap.q; em.desce = 0; em.livre = undefined; em.vMola = Math.max(-1.3, subida * .5); ronco.pousou(); fumo.soltar(pos_.copy(pos).setY(pos.y - .2), .6); dizer({ palco: 'Pousou no coreto!', cobertura: 'Pousou em cima do coreto!', telhado: /Ros/.test(casas.nome(nx, nz)) ? 'Pousou na igreja do Rosário!' : /igreja/.test(casas.nome(nx, nz)) ? 'Pousou na Matriz!' : 'Pousou no telhado!' }[ap.q] || (subida > -1.7 ? 'Pouso perfeito!' : 'Pousou!')); subida = 0;
    }
  }
  function pousar(dt) { // sozinho, num arco, até a vaga
    const { pos, casa, giro } = em; volta.t += dt; ronco.quadro(dt, 3 * (1 - volta.t / volta.dura), false); const q = Math.min(1, volta.t / volta.dura), e = q * q * (3 - 2 * q); pos.lerpVectors(volta.de, casa, e); pos.y = Math.max(casa.y, volta.de.y + (casa.y - volta.de.y) * e ** 2.2) + Math.sin(Math.PI * e) * volta.alto;
    const g = (q < .75 ? Math.atan2(casa.x - volta.de.x, casa.z - volta.de.z) : giro) - em.rumo; em.rumo += Math.atan2(Math.sin(g), Math.cos(g)) * Math.min(1, dt * 3); tomba *= 1 - Math.min(1, dt * 4); subida = -1; if (q >= 1) sair();
  }
  const palco = () => altura(coreto.x, coreto.z), naBeirada = (x, z) => Math.hypot(x - coreto.x, z - coreto.z) < coreto.raio + 1.5; // a borda de pedra em volta do piso do coreto
  // a velocidade é o carro todo indo para em.vai; em.rumo é para onde ele aponta. Aqui, a velocidade nova, em x e z
  function levar(vx, vz) { const v = Math.hypot(vx, vz); if (v < .05) { vel = 0; em.vai = em.rumo; return; } const a = Math.atan2(vx, vz) - em.rumo, f = Math.atan2(Math.sin(a), Math.cos(a)), re = Math.abs(f) > Math.PI / 2; vel = re ? -v : v; em.vai = em.rumo + (re ? f - Math.sign(f) * Math.PI : f); }
  // pulou encostado na guia (ou quase parado, de frente para ela): o pulo leva o carro para cima dela
  function embala(L) {
    const s = L.acelera ? 1 : L.re ? -1 : 0, q = s && Math.abs(vel) < EMBALA && !em.jeito.sobeGuia && bordas?.perto(em.pos.x, em.pos.z); if (!q || q.d < 0) return;
    if ((Math.sin(em.rumo) * q.nx + Math.cos(em.rumo) * q.nz) * s < -.3) { vel = s * EMBALA; em.vai = em.rumo; }
  }
  // o pneu na guia: com força, bate e volta; de leve ou de raspão, encosta e corre junto dela
  function naGuia(q, dt) {
    const vx = Math.sin(em.vai) * vel, vz = Math.cos(em.vai) * vel, entra_ = -(vx * q.nx + vz * q.nz); if (entra_ <= 0) return; const forte = entra_ > 1.8, tx = vx + q.nx * entra_, tz = vz + q.nz * entra_, corre = Math.hypot(tx, tz), f = forte ? 1 - Math.min(.35, entra_ * .06) : 1 - Math.min(.5, dt * .8), volta_ = forte ? entra_ * .4 : 0;
    levar(tx * f + q.nx * volta_, tz * f + q.nz * volta_); const { pos } = em;
    if (forte) { pancada = entra_; ronco.guia(entra_); if (em.s) { em.s.vy += Math.min(1.1, entra_ * .16); em.s.va -= Math.min(5, entra_ * .8) * Math.sign(vel || 1) * -1; } borracha?.faiscar(q.px + q.nx * .1, pos.y + .08, q.pz + q.nz * .1, tx, tz, Math.min(14, Math.round(entra_ * 2.2))); if (toque) navigator.vibrate?.(Math.min(60, Math.round(entra_ * 9))); if (!avisou) { avisou = true; dizer(q.escada ? 'Escada, só a pé ou de jipe!' : `Bateu na guia! Pule para subir (${toque ? 'botão Pulo' : 'tecla Q'}) ou vá pela rampa, nas faixas de pedestres.`, 5); } }
    else if (corre > 1.6) { em.risca = (em.risca || 0) - dt; if (em.risca <= 0) { em.risca = .07; borracha?.faiscar(q.px + q.nx * .1, pos.y + .06, q.pz + q.nz * .1, tx, tz, 2); ronco.guia(.35); } const a = Math.atan2(tx, tz) - em.rumo, g = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(g) < 1.5 && !(em.preso > 0)) em.rumo += g * Math.min(1, dt * 4); } // o bico acompanha a guia
  }
  // dentro do looping: a fita leva o carro, que só precisa da velocidade com que entrou
  function naVolta(dt) {
    const k = em.loop; vel = voltas.andar(k, dt, em.pos); em.rumo = em.vai = k.rumo; em.laco = -k.a; em.esterco = em.incl = tomba = subida = 0; em.desliza = 0; em.patina = false; for (const f of em.chamas) f.visible = true;
    if (k.a >= Math.PI * 2) { em.loop = null; em.laco = 0; em.pos.y = pistas.altura(em.pos.x, em.pos.z); em.carga = 1; em.turbo = Math.max(em.turbo, .5); vel = Math.max(vel, 9.5); if (em.s) { em.s.era = em.pos.y; em.s.vy -= 1; } aplauso('Looping'); ronco.guia(1.2); if (toque) navigator.vibrate?.(25); }
    ronco.quadro(dt, vel, true, 0); ronco.pneu(0, vel); if (dt > 0) molejo(em, dt, 0, 0);
  }
  function dirigir(dt, soTela) {
    if (em.mega) { naMega(dt, soTela); return; } if (em.loop) { comandos(soTela, dt); naVolta(dt); return; } const x0 = em.pos.x, z0 = em.pos.z;
    const { pos, casa } = em, L = comandos(soTela, dt), eraVel = vel, chao = pistas.altura; const querTurbo = L.turbo; if (prova === 'parado') { L.acelera = L.vira = vel = 0; L.turbo = L.re = L.truque = false; }
    { const pisa = querTurbo && !em.pisava; em.pisava = querTurbo; if (prova === 'parado' && pisa) em.pisou = t; } if (pancada > 0) pancada = 0; em.vacuo = Math.max(0, (em.vacuo || 0) - dt * 1.5); // o turbo tocado antes do "já" vale a largada perfeita (corrida.js)
    // turbo: um estouro de velocidade, que depois leva uns segundos para encher de novo
    if (L.turbo && em.carga >= 1) { em.turbo = TURBO; em.carga = 0; ronco.turbo(); } em.turbo = L.re && !L.turbo ? 0 : Math.max(0, em.turbo - dt); /* a ré corta o turbo */ if (!em.turbo) em.carga = Math.min(1, em.carga + dt / ENCHE); guia.carga(em.turbo ? em.turbo / TURBO : em.carga, em.turbo > 0);
    if (L.truque) { if (!em.ar) { embala(L); em.ar = { vy: em.jeito.pulo, x: pos.x, z: pos.z, t: 0, pulo: true, salto: true }; if (em.s) em.s.vy -= .9; ronco.tocar('boing'); } else if (!em.truque && em.ar.t > .06) { const deLado = Math.abs(em.esterco) > .3; truque(em, deLado ? 'rola' : 'laco', deLado ? -Math.sign(em.esterco) : L.re ? 1 : -1, .62); em.ar.vy = Math.max(em.ar.vy, 1.7); em.ar.salto = true; em.ar.volta = deLado ? 'Parafuso' : 'Cambalhota'; } } // pulo de mola; de novo no ar, cambalhota (virando, parafuso)
    const forte = em.turbo > 0, { jeito } = em, quer = forte ? jeito.voa : L.acelera ? jeito.corre * (1 + .13 * Math.min(1, em.vacuo)) * (.3 + .7 * L.acelera) * (1 - .3 * suave(Math.abs(em.esterco), .25, 1)) /* virando muito, alivia sozinho e fecha a curva */ : L.re ? -2.2 : 0; if (!em.ar) { // o motor empurra com força quase até o fim da velocidade; o freio segura de verdade (menos com o volante virado, para sair de traseira); sem o pé, ele rola
      const a = L.re && vel > .2 ? FREIO * (1 - .55 * Math.min(1, Math.abs(em.esterco))) : forte ? 12 * (1 - .9 * Math.min(1, Math.abs(vel) / quer) ** 2) : quer > 0 ? (vel > quer ? 6 : jeito.forca * (1 - .88 * Math.min(1, Math.max(0, vel) / quer) ** 3)) : quer < 0 ? 5 : SOLTO;
      vel += lim(quer - vel, -a * dt, a * dt); if (!quer && Math.abs(vel) < .05) vel = 0;
    }
    em.esterco += (L.vira - em.esterco) * Math.min(1, dt * (Math.abs(L.vira) < Math.abs(em.esterco) ? 20 : 7)); /* volta ao meio mais depressa do que vira */ em.escapa = L.re && vel > 4.5 && Math.abs(em.esterco) > .55 ? .5 : Math.max(0, (em.escapa || 0) - dt); /* um toque no freio, virando: a traseira escapa por meio segundo */ const solta_ = em.escapa > 0, volteia = Math.min(VOLTEIA, ADERE * jeito.agarra * (solta_ ? 1.35 : .88) / Math.max(1, Math.abs(vel))), gira = Math.max(quer ? .5 : 0, Math.min(1, Math.abs(vel) / 2.5)) * (em.ar ? .35 : 1); em.gira = (em.gira || 0) + (em.esterco * volteia * gira * (vel < -.1 ? -1 : 1) - (em.gira || 0)) * Math.min(1, dt * (Math.abs(em.esterco) < .15 ? 30 : 18)); em.rumo += em.gira * dt; /* o peso do carro: não gira de estalo */ // encostado numa parede, acelerando, ainda vira
    em.vai ??= em.rumo; const puxa = vel > 1 && !em.ar && voltas?.puxar(pos.x, pos.z, em.rumo); if (puxa) { const e = Math.min(1, dt * 5); em.rumo += puxa.falta * e; em.vai += Math.atan2(Math.sin(em.rumo - em.vai), Math.cos(em.rumo - em.vai)) * e; pos.x += puxa.x * e; pos.z += puxa.z * e; vel += (10.5 - vel) * Math.min(1, dt * 4); } /* as setas do looping */ let lateral = 0, desliza = 0;
    if (!em.ar) { // o pneu: quanto mais de lado, mais ele segura, até o pico; passou dele, escorrega e segura menos. Freando na curva ou no turbo, o carro sai de traseira
      const a = Math.atan2(Math.sin(em.rumo - em.vai), Math.cos(em.rumo - em.vai)), m = Math.abs(a), v = Math.abs(vel), segura = m < PICO ? m / PICO : Math.max(.62, 1 - (m - PICO) * .9), freia = em.escapa > 0 ? .7 : L.re && vel > 2 ? .8 : 1, vira_ = Math.sign(a) * Math.min(m, ADERE * jeito.agarra * freia * segura / Math.max(1.2, v) * dt);
      em.vai += vira_; lateral = dt > 0 ? vira_ / dt * vel : 0; if (m > LARGA) em.rumo -= Math.sign(a) * (m - LARGA) * Math.min(1, dt * 10); // não roda feito pião
      if (v > 3) { desliza = suave(m, PICO * .9, .5); vel *= 1 - Math.min(.5, desliza * .5 * dt); }
      if (desliza > .2) em.deriva = (em.deriva || 0) + dt; else if (em.deriva) { if (em.deriva > .6 && m < PICO && quer > 0) { const q = Math.min(1.5, em.deriva); vel = Math.min(jeito.voa, vel + q); em.carga = Math.min(1, em.carga + q * .35); aplauso('Derrapada'); } if (m < PICO * .6 || v < 2) em.deriva = 0; } // segurou a derrapada e endireitou: ganha um empurrão e enche o turbo
    } else em.deriva = 0;
    em.desliza = desliza; const larga = !forte && L.acelera > .85 && vel >= 0 && vel < 2.4, patina = !em.ar && (larga || forte && Math.abs(vel) < jeito.voa * .6); em.patina = patina; // larga: na arrancada os pneus de trás também patinam
    const naRampa = pistas.em(pos.x, pos.z), impulso = naRampa && !em.ar ? pistas.ladeira(pos.x, pos.z, em.vai) * vel : 0;
    const daPonta = () => { const r = !em.ar && vel > 0 ? pistas.em(pos.x, pos.z) : null; return !!r?.q.salta && r.k > .8 && Math.cos(em.vai - r.q.giro) > .5; }; // na ponta da rampa do coreto: dali se voa por cima da grade, que não tem chão embaixo
    const noBusto = (x, z) => { const m = coisas().monumento; return !!m && Math.hypot(x - m.x, z - m.z) < 2.7; }; // voando, atravessa o monumento: quem salta do coreto batia na cabeça dele e voltava
    const passa = (x, z) => { let h = chao(x, z); if ((em.ar || daPonta()) && !Number.isFinite(h) && naBeirada(x, z)) h = palco(); const sobe = h - pos.y; return Number.isFinite(h) && sobe <= jeito.degrau && (em.ar || naRampa || sobe >= -jeito.degrau) && (dentro(limites, x, z) || !!estrada?.(x, z)) && !fechado(x, z) && (cabe(x, z) || em.ar && noBusto(x, z) || Math.hypot(x - casa.x, z - casa.z) < 1 || !cabe(pos.x, pos.z)); };
    const vira = (dx, dz, a) => [dx * Math.cos(a) + dz * Math.sin(a), dz * Math.cos(a) - dx * Math.sin(a)]; // o passo, desviado de a para o lado de quem aumenta o rumo
    const guias_ = bordas && !jeito.sobeGuia ? bordas : null, cabe_ = (nx, nz) => Math.abs(Math.sin(em.rumo) * nx + Math.cos(em.rumo) * nz) * FRENTE + Math.abs(Math.cos(em.rumo) * nx - Math.sin(em.rumo) * nz) * LADO + MEIA_GUIA; // rodando ou voando de rampa não se sobe na guia, só pelas rebaixadas; pulando (Q), sobe. Descer, desce em qualquer lugar
    const barra = (x, z, x2, z2) => em.ar?.salto || em.subiu ? guias_.escada?.(x, z, x2, z2, cabe_) : guias_.barra(x, z, x2, z2, cabe_); // a escada da Matriz barra até quem pula
    const n = Math.max(1, Math.ceil(Math.abs(vel) * dt / .08)); let p = vel * dt / n, dx0 = Math.sin(em.vai) * p, dz0 = Math.cos(em.vai) * p, raspou = 0, bateu_ = 0;
    for (let i = 0; i < n; i++) {
      if (guias_) { let q = barra(pos.x, pos.z, pos.x + dx0, pos.z + dz0); if (q) { if (em.ar) { const vx = Math.sin(em.vai) * vel, vz = Math.cos(em.vai) * vel, e = Math.min(0, vx * q.nx + vz * q.nz); levar(vx - q.nx * e, vz - q.nz * e); } /* no ar, corre ao lado dela */ else if (bateu_++ < 3) naGuia(q, bateu_ > 1 ? 0 : dt); p = vel * dt / n; dx0 = Math.sin(em.vai) * p; dz0 = Math.cos(em.vai) * p; raspou = 0; q = barra(pos.x, pos.z, pos.x + dx0, pos.z + dz0); if (q) { const e = dx0 * q.nx + dz0 * q.nz; dx0 -= q.nx * e; dz0 -= q.nz * e; if (barra(pos.x, pos.z, pos.x + dx0, pos.z + dz0)) break; } } }
      let [dx, dz] = raspou ? vira(dx0, dz0, raspou) : [dx0, dz0];
      if (!passa(pos.x + dx, pos.z + dz)) { // encostou: desliza pelo lado que desvia menos (na dúvida, o do volante) em vez de parar
        const lado = Math.sign(em.esterco) || em.lado || 1; let a = 0; for (const d of DESVIOS) { for (const l of [lado, -lado]) { const [x, z] = vira(dx0, dz0, d * l); if (passa(pos.x + x, pos.z + z) && passa(pos.x + x * 3, pos.z + z * 3)) { a = d * l; break; } } if (a) break; }
        if (!a) { if (Math.abs(vel) > .8) { pancada = Math.abs(vel); ronco.bateu(Math.abs(vel)); } if (vel > 4) { ronco.tocar('boing'); em.ar ||= { vy: 1.3, x: pos.x, z: pos.z, t: 0, pulo: true }; vel *= -.55; } else vel *= -.3; em.vai = em.rumo; em.preso = .7; break; } // sem saída: um pulinho para trás, e o bico procura o caminho
        raspou = a; em.lado = Math.sign(a); [dx, dz] = vira(dx0, dz0, a);
      }
      const ponta = daPonta(); pos.x += dx; pos.z += dz; if (em.ar) continue; const h = chao(pos.x, pos.z); if (ponta && !pistas.em(pos.x, pos.z)) { vel = Math.max(vel, 4.5); em.ar = { vy: Math.max(impulso, vel * .5), x: pos.x, z: pos.z, t: 0, pulo: false }; continue; }
      if (h < pos.y - (naRampa ? .06 : guias_ && Math.abs(vel) > 1.5 ? .09 : jeito.degrau / 2) && (naRampa || guias_ || vel > 9)) { em.ar = { vy: Math.max(0, impulso), x: pos.x, z: pos.z, t: 0, pulo: !naRampa && vel <= 9 }; } else pos.y = h; // desceu a guia (cai dela e bate no chão), acabou a tábua (ou desceu a escada no turbo): sai voando com a velocidade que tinha
    }
    if (em.subiu && !em.ar) { const q = guias_?.perto(pos.x, pos.z); em.subiu = !!q && q.d > 0 && q.d < cabe_(q.nx, q.nz); } // caiu do pulo com o bico na calçada: termina de subir
    if (guias_ && !em.ar && !em.subiu) { const q = guias_.barra(pos.x, pos.z, pos.x - Math.sin(em.rumo) * 1e-4, pos.z - Math.cos(em.rumo) * 1e-4, cabe_) || guias_.perto(pos.x, pos.z); const f = q && q.d > 0 ? cabe_(q.nx, q.nz) - q.d : 0; if (f > .01 && !guias_.aberta(q)) { const e = Math.min(f, dt * 1.6), x = pos.x + q.nx * e, z = pos.z + q.nz * e; if (passa(x, z)) { pos.x = x; pos.z = z; pos.y = chao(x, z); } } } // virou com o bico em cima da guia: ela o empurra de volta
    if (raspou) { // de raspão quase não freia; de frente, freia bastante. O bico acompanha a beirada
      if (Math.abs(raspou) > .7 && Math.abs(vel) > 2.5 && !em.raspa) ronco.bateu(Math.abs(vel) * .5); em.raspa = .3; const f = 1 - Math.cos(raspou); vel *= 1 - Math.min(.5, f * dt * 5); const g = lim(raspou, -1, 1) * Math.min(1, dt * 7); em.rumo += g; em.vai += g;
    } else em.raspa = Math.max(0, (em.raspa || 0) - dt);
    { const k = em.ar ? null : voltas?.entrar(x0, z0, pos.x, pos.z, em.rumo, vel); if (k) { semTruque(em); em.loop = k; em.deriva = 0; borracha?.soltar(); ronco.turbo(); } }
    // num canto entre duas guias ele ficava parado com o motor empurrando: depois de um instante, vira para o lado aberto
    if (!em.ar && !em.loop && dt > 0 && quer > 0 && Math.abs(vel) > .6 && Math.hypot(pos.x - x0, pos.z - z0) < Math.abs(vel) * dt * .15) { em.trava = (em.trava || 0) + dt; if (em.trava > .2) { em.trava = 0; em.preso = .7; vel = Math.min(vel, 1.5); } } else em.trava = 0;
    if (em.preso > 0) { em.preso -= dt; if (quer > 0) { // vira para o lado com mais pista
      let melhor = -1, para = em.rumo; for (let i = 0; i < 16; i++) { const g = em.rumo + i * Math.PI / 8, s = Math.sin(g), c = Math.cos(g); let d = .1; while (d < 3 && passa(pos.x + s * d, pos.z + c * d) && !guias_?.barra(pos.x + s * (d - .1), pos.z + c * (d - .1), pos.x + s * d, pos.z + c * d, () => .3)) d += .15; d += Math.cos(g - em.rumo) * .4; if (d > melhor) { melhor = d; para = g; } }
      const falta = Math.atan2(Math.sin(para - em.rumo), Math.cos(para - em.rumo)); em.rumo += lim(falta, -dt * 5, dt * 5);
    } }
    if (em.ar) {
      const a = em.ar, h = chao(pos.x, pos.z); a.t += dt; a.vy -= PESO * dt; pos.y += a.vy * dt;
      if (!Number.isFinite(h)) { if (pos.y < palco() + .05) { pos.y = palco() + .05; a.vy = Math.max(a.vy, .5); vel = Math.max(vel, 3); } } else // por cima da beirada do coreto não se pousa: escorrega para fora
      if (pos.y <= h) { pos.y = h; em.ar = null; if (a.salto) em.subiu = true; if (em.s) em.s.vy += a.vy * .55; ronco.bateu(-a.vy * 1.3); const m = Math.hypot(pos.x - a.x, pos.z - a.z), volta = a.volta; if (a.mega) a.mega(m); else if (volta) { em.carga = 1; aplauso(volta); fumo.soltar(pos_.copy(pos), .7); } else if (!a.pulo && a.t > .3 && m > 1) saltou(m); if (a.vy < -2.4) em.ar = { vy: -a.vy * .28, x: pos.x, z: pos.z, t: 0, pulo: true }; if (em.truque) { em.truque.t = Math.max(em.truque.t, em.truque.dura * .82); } } // cambalhota enche o turbo; e ele quica ao cair
    }
    if (!prova && Math.abs(vel) > FORTE && derrubar(pos.x + Math.sin(em.rumo) * .3, pos.z + Math.cos(em.rumo) * .3, .85, Math.sin(em.vai) * vel, Math.cos(em.vai) * vel, eu().posicao)) { ronco.bateu(Math.abs(vel)); vel *= .6; } // atropelou com força: a pessoa voa, cai e se levanta
    const L2 = .37 * ESCALA, s = Math.sin(em.rumo) * L2, c = Math.cos(em.rumo) * L2, bico = em.ar ? Math.atan2(em.ar.vy, Math.abs(vel) + 2) * .8 : lim(Math.atan2(chao(pos.x + s, pos.z + c) - chao(pos.x - s, pos.z - c), L2 * 2) || 0, -.45, .45);
    em.incl += (bico - em.incl) * Math.min(1, dt * (em.ar ? 5 : 11)); for (const f of em.chamas) { f.visible = forte; f.scale.set(1, 1, .8 + Math.random() * .7); }
    ronco.quadro(dt, vel, L.acelera || forte, 0); ronco.pneu(em.ar ? 0 : Math.max(desliza, patina ? (larga ? .22 : .5) : 0), em.ar ? 0 : Math.abs(vel)); if (borracha && dt > 0) rastro(patina, desliza, dt); tomba = subida = 0; if (dt > 0) molejo(em, dt, lim((vel - eraVel) / dt, -14, 14), em.ar ? 0 : lim(lateral, -14, 14)); // quem inclina a carroceria é a força do pneu
  }
  // as marcas no chão e a fumaça: as rodas de trás e, bem de lado, também as da frente
  function rastro(patina, desliza, dt) {
    const s = Math.sin(em.rumo) * ESCALA, c = Math.cos(em.rumo) * ESCALA; em.m.rodas.forEach((r, j) => { const x = em.pos.x + r.x * c + r.z * s, z = em.pos.z - r.x * s + r.z * c, q = em.ar ? 0 : r.frente ? Math.max(0, desliza - .45) : Math.max(desliza, patina ? .7 : 0); borracha.marcar(j, x, z, (r.larga || .1) * ESCALA, q); if (!r.frente && q > .3) borracha.fumaca(x, em.pos.y, z, q, dt); });
  }
  let recorde = 0; const saltou = m => { const melhor = m > recorde + .05; recorde = Math.max(recorde, m); salto.textContent = `Salto de ${m.toFixed(1).replace('.', ',')} m!${melhor ? '' : ` O melhor foi ${recorde.toFixed(1).replace('.', ',')} m.`}`; salto.hidden = false; some = 2.5; };
  // as quatro molas: cada roda acompanha o chão embaixo dela e empurra o seu canto da carroceria; o amortecedor freia o balanço.
  // s: altura, bico e tombo da carroceria em relação ao carro, com as velocidades. Contas em passos curtos, para a mola não estourar em celular lento
  function molejo(q, dt, arranca, curva_) {
    const { pos, rumo, m } = q, s = q.s ||= { y: 0, vy: 0, a: 0, va: 0, b: 0, vb: 0, era: pos.y }, sn = Math.sin(rumo) * ESCALA, cs = Math.cos(rumo) * ESCALA, { mola: K, freio: D, curso, tomba: T } = q.jeito, plano = Math.tan(q.incl);
    const pulo = pos.y - s.era; s.era = pos.y; if (!q.ar && !q.loop && !q.mega && Math.abs(pulo) > .03 && Math.abs(pulo) < .25 && !pistas.em(pos.x, pos.z)) s.y -= pulo / ESCALA; // subiu ou desceu a guia: a carroceria vem depois
    const chao = m.rodas.map(r => { if (q.loop) return 0; if (q.ar || q.mega?.voa) return -.06; if (q.mega || q.largado === Infinity) return 0; const x = pos.x + r.x * cs + r.z * sn, z = pos.z - r.x * sn + r.z * cs, h = pistas.altura(x, z); return (Number.isFinite(h) ? lim((h - pos.y) / ESCALA - r.z * plano, -curso, curso) : 0) + Math.sin(x * 23) * Math.sin(z * 23) * .006; }); // no ar, as rodas pendem; no chão, o calçamento treme de leve
    const n = Math.ceil(dt / .008), h = dt / n;
    for (let i = 0; i < n; i++) {
      let fy = 0, fa = 0, fb = 0;
      m.rodas.forEach((r, j) => { const canto = s.y - s.a * r.z + s.b * r.x, v = s.vy - s.va * r.z + s.vb * r.x, f = (((q.ar ? 0 : chao[j]) - canto) * K - v * D) / 4; fy += f; fa -= f * r.z * 7; fb += f * r.x * 7; });
      s.vy += fy * h; s.va += (fa - arranca * 3.2) * h; s.vb += (fb + curva_ * 4) * h; s.y += s.vy * h; s.a += s.va * h; s.b += s.vb * h;
    }
    s.y = lim(s.y, -.09, .13); s.a = lim(s.a, -T, T); s.b = lim(s.b, -T, T);
    m.corpo.position.y = s.y; m.corpo.rotation.set(s.a, 0, s.b);
    if (m.mancha) { const h = q.ar ? pistas.altura(pos.x, pos.z) : pos.y, longe = Number.isFinite(h) ? Math.max(0, pos.y - h) : 9; m.mancha.visible = !q.loop && !q.mega?.voa && longe < 2.5; m.mancha.position.y = .025 - longe / ESCALA; const k = 1 + longe * .3; m.mancha.scale.set(k, 1, k); } // pulando, a mancha fica no chão
    m.rodas.forEach((r, j) => { r.eixo.position.y = r.raio + chao[j]; r.eixo.rotation.y = r.frente ? q.esterco * .5 : 0; r.roda.rotation.x += (q === em && q.patina && !r.frente ? Math.max(vel, 9) : vel) * dt / r.raio / ESCALA; esticar(r.mola, r.eixo.position.y, (r.topo ?? (r.frente ? .3 : .38)) + s.y - s.a * r.z + s.b * r.x); }); m.volante.rotation.z = -q.esterco * 1.4; if (q === em) m.chave.rotation.x -= vel * dt * 1.2;
  }
  // o avião: no ar as pernas esticam; ao tocar o chão, o corpo afunda nas molas e balança até parar
  function pernas(q, dt, ar) {
    const alvo = ar ? .05 : 0, n = Math.ceil(dt / .008), h = dt / n; for (let i = 0; i < n; i++) { q.vMola += ((alvo - q.mola) * 260 - q.vMola * 9) * h; q.mola = lim(q.mola + q.vMola * h, -.07, .07); }
    const { m } = q, [v, s] = ar && q.lemes || [0, 0], leva = (o, eixo, a) => { o.rotation[eixo] += (a - o.rotation[eixo]) * Math.min(1, dt * 9); }; m.trem.position.y = ar ? -q.mola : 0; m.corpo.position.y = ar ? 0 : q.mola; // no ar quem desce são as rodas
    for (const o of m.molas) esticar(o, m.trem.position.y - .27, m.corpo.position.y - .1); leva(m.asas[0], 'x', v * .45); leva(m.asas[1], 'x', -v * .45); leva(m.profundor, 'x', s * .5); leva(m.deriva, 'y', v * .4);
  }
  return {
    brinquedos: lista, ronco, pistas, guia, casas, dados: { cabe, coisas, terreno, naPraca, fechado }, obstaculos: lista.map(q => ({ x: q.casa.x, z: q.casa.z, r: q.r })), caixa, get dentro() { return !!modo; }, get pilota() { return modo === 'heli'; }, get cameraSolta() { return solta; }, get voa() { return modo === 'voa' || modo === 'heli'; }, heli, vagaDe: qual => { const q = lista.find(b => b.qual === qual); if (q && q !== em) praVaga(q); }, construcao: casas.altura, get noChao() { return (modo === 'voa' || modo === 'heli') && !!(em.solo || em.queda); }, get noCoreto() { return (modo === 'voa' || modo === 'heli') && !!em.noCoreto; }, get noPalco() { return (modo === 'voa' || modo === 'heli') && !!em.solo && em.onde === 'palco'; }, get esporte() { return esporte; }, vao, colunas, get em() { return em; }, get vel() { return vel; }, get ficou() { return this.ficouDe('aviao'); }, ficouDe: tipo => lista.find(q => q.tipo === tipo)?.ficou || null, // ficou: onde a pessoa desceu, ao lado do avião que a espera
    montar(cena) {
      for (const q of lista) { q.m = q.tipo === 'aviao' ? aviao(mola) : q.tipo === 'heli' ? helicoptero(mola)  : CARROS[q.qual].faz(mola); if (q.tipo === 'carro' && !no2d) assentado(q.m); if (q.m.jeito) q.jeito = q.m.jeito; q.m.g.visible = q.ali; q.m.g.rotation.order = 'YXZ'; q.m.g.scale.setScalar(ESCALA); cena.add(q.m.g);
        if (q.tipo === 'carro') q.chamas = [-1, 1].map(l => { const f = new THREE.Mesh(new THREE.ConeGeometry(.045, .3, 8).rotateX(-Math.PI / 2).translate(0, 0, -.15), new THREE.MeshBasicMaterial({ color: '#6fc4ff', transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false })); const [fx, fy, fz] = q.m.fogo || [.07, .2, -.68]; f.position.set(l * fx, fy, fz); f.visible = false; q.m.corpo.add(f); return f; }); // o fogo do turbo
      }
      cena_ = cena; pistas.montar(cena); voltas?.montar(cena); fumo = poeira(cena); if (!no2d) borracha = pneus(cena, pistas.altura); heli?.montar(cena);
      const c = lista.find(q => q.tipo === 'carro'); if (c) { // o carrinho espera virado para o lado com mais caminho livre
        let melhor = -1; for (let i = 0; i < 24; i++) { const g = c.giro + i * Math.PI / 12; let d = 1.1; while (d < 14 && [-.35, 0, .35].every(l => livre(c.casa.x + Math.sin(g) * d + Math.cos(g) * l, c.casa.z + Math.cos(g) * d - Math.sin(g) * l))) d += .3; if (d > melhor + .2) { melhor = d; c.rumo = g; } } c.giro = c.rumo;
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(36 * 3), 3));
      brilhos = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#b9f26a', size: .07, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); brilhos.frustumCulled = false; brilhos.visible = false; cena.add(brilhos);
    },
    descer() { if (modo) sair(); },
    get revela() { return revela > 0 && modo === 'heli'; }, get mega() { return modo === 'dirige' && em.mega || null; }, // na megarrampa: a câmera desce junto
    filmados: () => [...(mega?.grupo ? [{ grupo: mega.grupo, tudo: false }] : []), ...lista.filter(q => q.m).map(q => ({ grupo: q.m.g, tudo: true })), ...[...(pistas.lista || []), ...(voltas?.lista || [])].filter(q => q.g).map(q => ({ grupo: q.g, tudo: false })), ...[...(borracha?.desenhos || []), brilhos].filter(Boolean).map(grupo => ({ grupo, nunca: true }))], // para o vídeo (video.js): os veículos, as rampas e os loopings
    // para a corrida (corrida.js)
    get dirige() { return modo === 'dirige'; }, get prova() { return prova; }, set prova(q) { if (!!q !== !!prova && modo === 'dirige') { pistas.mostrar(true, !!q, sentido); voltas?.mostrar(!q); } prova = q; }, set sentido(f) { sentido = f; }, // correndo, só as rampas das ruas, viradas para onde se corre, e nenhum looping
    subir(qual) { const q = lista.find(b => b.qual === qual); if (!q?.m || modo || eu().voando || !ligado()) return false; if (q.tipo === 'carro') praVaga(q); subirEm(q); return true; },
    por(x, z, rumo) { if (modo !== 'dirige') return; em.pos.set(x, altura(x, z), z); em.rumo = em.vai = rumo; em.ar = em.s = em.loop = em.mega = null; em.subiu = false; em.deriva = 0; borracha?.soltar(); semTruque(em); em.incl = em.esterco = em.turbo = em.preso = 0; em.carga = 1; vel = 0; },
    get pancada() { return pancada; }, get correndo() { return modo === 'dirige' && em ? { v: Math.abs(vel), vira: em.esterco, turbo: em.turbo > 0 || !!em.loop, rumo: em.rumo, x: em.pos.x, y: em.pos.y, z: em.pos.z } : null; },
    vacuo() { if (modo === 'dirige') { const novo = !em.vacuo; em.vacuo = 1.4; return novo; } return false; }, // atrás de outro carro: menos ar na frente
    largou() { // o "já": quem tocou no turbo no finzinho da contagem sai empurrado
      const q = modo === 'dirige' && em.pisou !== undefined ? t - em.pisou : -1; if (em) em.pisou = undefined; if (q < 0) return ''; if (q > .75) return 'cedo'; vel = 5.5; em.turbo = TURBO * .65; em.carga = Math.max(em.carga, .5); ronco.turbo(); return 'perfeita';
    },
    // outro carro encostou, vindo do lado (nx, nz) para cá, com a velocidade (vx, vz): devolve a força da pancada
    esbarrar(nx, nz, entrou, vx, vz) {
      if (modo !== 'dirige' || em.loop || em.ar) return 0; const mx = Math.sin(em.vai ?? em.rumo) * vel, mz = Math.cos(em.vai ?? em.rumo) * vel, f = Math.max(0, (vx - mx) * nx + (vz - mz) * nz), { pos } = em, x = pos.x + nx * entrou * .6, z = pos.z + nz * entrou * .6, h = pistas.altura(x, z);
      if (cabe(x, z) && Number.isFinite(h) && Math.abs(h - pos.y) < .08 && !((bordas?.perto(x, z)?.d ?? 9) < .3)) { pos.x = x; pos.z = z; pos.y = h; } if (f < .15) return 0; const g = Math.min(f, 4) * .55; levar(mx + nx * g, mz + nz * g); if (em.s) em.s.vb += (nx * Math.cos(em.rumo) - nz * Math.sin(em.rumo)) * Math.min(2, f) * -.9; if (f > .8) { pancada = Math.max(pancada, f); ronco.bateu(f); borracha?.faiscar(pos.x - nx * .3, pos.y + .15, pos.z - nz * .3, mx, mz, Math.min(10, Math.round(f * 2))); if (toque) navigator.vibrate?.(Math.min(40, Math.round(f * 9))); } return f;
    },
    fantasma(cor, qual = 'carro') { const m = assentado((CARROS[qual] || CARROS.carro).faz(mola, cor)); m.g.rotation.order = 'YXZ'; m.g.scale.setScalar(ESCALA); m.rodas.forEach(r => esticar(r.mola, r.raio, r.topo ?? (r.frente ? .3 : .38))); return m; },
    sentar(g, m) { m.g.updateMatrixWorld(true); if (!tamanhos.has(g)) tamanhos.set(g, g.scale.x); g.scale.setScalar(tamanhos.get(g) * MENOR); g.rotation.order = 'YXZ'; g.quaternion.setFromRotationMatrix(semEscala.extractRotation(m.corpo.matrixWorld)); g.position.set(...(m.banco || [0, .17, -.14])).applyMatrix4(m.corpo.matrixWorld); },
    crescer(g) { if (tamanhos.has(g)) { g.scale.setScalar(tamanhos.get(g)); g.rotation.x = g.rotation.z = 0; } },
    quadro(dt, cameraSolta) { sintonizar(); // depois de eu.andar: no brinquedo, quem manda na posição do boneco é ele
      if (!brilhos || !ligado()) { if (modo) sair(); if (k) { k = 0; tamanho(eu().grupo); } caixa.hidden = true; return; }
      if (modo === 'dirige' && ruaPronta) { const q = `${ruaPronta(1)} ${ruaPronta(2)}`; if (q !== ruas_) { ruas_ = q; pistas.mostrar(true, !!prova, sentido); voltas.mostrar(!prova); } } /* a rua acabou de ser montada com a pessoa já dirigindo */
      mega?.quadro(dt); if (revela > 0) { revela -= dt; if (modo === 'heli') { const f = mega.rumo - em.rumo; em.rumo += Math.atan2(Math.sin(f), Math.cos(f)) * Math.min(1, dt * 2.5); } } bMega.hidden = !podeMega(); if (!bMega.hidden) rotular(bMega, 'cima', modo === 'heli' ? (em.solo && naTabua(em) ? 'Subir no carrinho' : 'Saltar') : em.mega && !em.mega.n ? 'Rampa do Céu' : 'Megarrampa'); pistas.quadro(dt); fumo.quadro(dt); borracha?.quadro(dt); if (!salto.hidden && (some -= dt) < 0) salto.hidden = true;
      t += dt; for (const q of lista) { if (q.pronta && q !== em && q.ali !== !!q.pronta()) { q.ali = !q.ali; q.m.g.visible = q.ali; if (q.ali) { q.casa.y = altura(q.casa.x, q.casa.z); praVaga(q); } } /* a rua dele acabou de ser montada */ if (q.ficou && q !== em && (q.ficou.falta -= dt) < 0 && Math.hypot(eu().posicao.x - q.pos.x, eu().posicao.z - q.pos.z) > 8) praVaga(q); }
      folego -= dt; if (em) girarTruque(em, dt); magia -= dt; const p = eu().posicao, antes = k, [perto, d] = maisPerto(p);
      if (!modo && k) { k = Math.max(0, k - dt * 1.6); tamanho(eu().grupo); } // desceu: cresce de novo
      if (modo === 'entra') { if (entra.voa && !em.ficou) { const f = em.giro - em.rumo; em.rumo += Math.atan2(Math.sin(f), Math.cos(f)) * Math.min(1, dt * 6); } entra.t += dt; k = Math.max(k, suave(entra.t, 0, ENCOLHE)); if (entra.t >= ENCOLHE + PULA) { modo = entra.voa ? 'voa' : entra.paira ? 'heli' : 'dirige'; if (entra.paira) { casas.montar(60); const f = em.ficou; if (f) em.onde = f.onde; em.ficou = null; em.tombo = 0; heli.entrar(em, !!f); } if (entra.voa) { casas.montar(60); if (em.ficou) { em.solo = true; em.onde = em.ficou.onde; em.livre = undefined; em.desce = em.parado = 0; tomba = em.tombo; em.ficou = null; em.tombo = 0; dizer(no2d ? 'Empurre a alavanca para decolar.' : 'Suba o acelerador para decolar.', 3); } else { em.rumo = em.giro; decolar(); if (!no2d) { dizer(toque ? 'Manche: puxe para subir, empurre para descer.' : 'Setas: manche (para baixo, sobe). Espaço e Shift: acelerador.', 6); dica = 14; }; } } if (!entra.voa && !entra.paira && !no2d) dizer(toque ? 'Aponte a alavanca para onde quer ir.' : 'Setas: dirigir. Espaço: turbo. Q: pulo.', 6); entra = null; k = 1; } } // tocou no botão: encolhe ao lado do brinquedo e pula para dentro
      if (Math.abs(k - antes) > 1e-4) magia = .3; brilhos.visible = magia > 0;
      if (brilhos.visible) { const a = brilhos.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const f = (i / a.count + t * .6) % 1, g = i * 2.4 + t * 4; a.setXYZ(i, p.x + Math.cos(g) * (.55 - f * .3), p.y + f * 1.8, p.z + Math.sin(g) * (.55 - f * .3)); } a.needsUpdate = true; }
      if (modo === 'voa') voar(dt, cameraSolta); else if (modo === 'volta') pousar(dt); else if (modo === 'dirige') dirigir(dt, cameraSolta); else if (modo === 'heli' && dt > 0) { casas.montar(4); const r = heli.voar(dt, cameraSolta); vel = r.vel; tomba = r.tomba; subida = 0; } if (dt > 0) heli?.quadro(dt, modo);
      for (const q of lista) { if (dt > 0) { if (q.tipo === 'heli') heli.animar(q, dt, q === em && modo !== 'entra'); else if (q.tipo === 'aviao') pernas(q, dt, q === em && modo !== 'entra' && !q.solo && !q.queda && q.pos.y > (modo === 'volta' ? q.casa.y + .15 : -Infinity)); else if (q !== em) { q.vai = undefined; molejo(q, dt, 0, 0); } } q.m.g.position.copy(q.pos); q.m.g.rotation.set((q === em ? -subida * .07 : 0) - q.incl + (q.laco || 0), q.rumo + (q.pirueta || 0), (q === em && !q.ficou ? tomba : q.tombo || 0) + (q.rola || 0)); if (q === em && q.tipo === 'aviao') { q.m.helice.rotation.z += dt * (q.queda ? 2 : 10 + vel * 3); q.m.chave.rotation.x -= dt * (1 + vel * .3); } }
      if (em) { // o corpo dentro do brinquedo, só do peito para cima
        const g = eu().grupo, ar = em.tipo !== 'carro', { corpo } = em.m; em.m.g.updateMatrixWorld(true); eu().guiando = true; tamanho(g); g.rotation.order = 'YXZ'; g.quaternion.setFromRotationMatrix(semEscala.extractRotation(corpo.matrixWorld)); g.position.set(0, em.tipo === 'heli' ? -.12 : ar ? -.08 : .17, em.tipo === 'heli' ? .15 : ar ? -.08 : -.14); if (em.m.banco) g.position.set(...em.m.banco); g.position.applyMatrix4(corpo.matrixWorld); p.set(em.pos.x, em.pos.y - olhos() + (ar ? .2 : .5), em.pos.z);
        if (entra) { const f = suave(entra.t, ENCOLHE, ENCOLHE + PULA), pulo = Math.sin(f * Math.PI) * .5; g.position.lerpVectors(entra.g, v3.copy(g.position), f); g.position.y += pulo; p.lerpVectors(entra.de, v3.copy(p), f); if (f < .5) g.rotation.set(0, Math.atan2(em.pos.x - entra.de.x, em.pos.z - entra.de.z), 0); }
      }
      bRadio.hidden = modo !== 'voa' && modo !== 'heli' && modo !== 'dirige'; bEsporte.hidden = !no2d || modo !== 'voa'; bCamera.hidden = no2d || (modo !== 'voa' && modo !== 'heli' && modo !== 'dirige'); deitar.hidden = !podeDeitar || (modo !== 'voa' && modo !== 'heli' && modo !== 'dirige'); rotular(deitar, 'deitar', cheia ? 'Tela em pé' : 'Tela deitada');
      caixa.hidden = !(((modo === 'voa' || modo === 'heli') && !em.queda) || modo === 'dirige' || (!modo && d < SOBE)); rotular(acao, modo === 'dirige' && prova ? 'fechar' : modo ? 'baixo' : 'enviar', modo === 'voa' || modo === 'heli' ? (em.solo && desce() ? (modo === 'heli' ? 'Descer do helicóptero' : 'Descer do avião') : 'Voltar à vaga') : modo === 'dirige' && prova ? 'Sair da corrida' : modo ? `Descer do ${em.nome}` : perto?.tipo === 'carro' ? `Dirigir o ${perto.nome}` : perto?.tipo === 'heli' ? 'Voar no helicóptero' : 'Voar no aviãozinho');
    },
  };
}
