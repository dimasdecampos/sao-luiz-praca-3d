// Conversa no passeio: chegando perto de alguém aparece "💬 Falar", e a frase escolhida sai num balão sobre o boneco.
// Frases prontas (pela rede vai só o número) ou texto livre, que passa pela moderação (moderacao.js) antes de sair
// e de novo quando chega (sala.js).
import { curvar } from './lentes.js';
import * as THREE from 'three';
import { rotular } from './icones.js';
import { janela } from './doca.js';
import { conferir, MAX_FALA } from './moderacao.js';

export const FRASES = ['Oi! 👋', 'Tchau! 👋', 'Vamos ver um vídeo no coreto? 🎬']; // só o básico: o resto a pessoa escreve no campo de texto
const DURA = 5000, INTERVALO = 1500; // ms: quanto o balão fica, e o mínimo entre duas falas

// area: a vista; camada: onde vão os balões; topo(id, v): põe em v o alto da cabeça do boneco (id null = o meu), ou undefined; dizer(n): avisa os outros; nome(id): o apelido, se tiver
export function conversa(area, camada, { topo, dizer, nome, doca, sozinho, falando }) { // sozinho(): tocou em Falar sem ninguém por perto; falando(id, ms): o balão dele apareceu
  const novo = (tag, classe, pai, texto = '') => { const el = document.createElement(tag); el.className = classe; el.textContent = texto; if (tag === 'button') el.type = 'button'; pai.append(el); return el; };
  const abrir = doca.item('fala', 'Falar', 2, 'vista-falar'), menu = novo('div', 'vista-frases folha', doca.base); doca.barra.before(menu); let temGente = false;
  const avisarJanela = janela(area, 'falar', () => mostrarMenu(false));
  // texto livre: uma linha, com aviso se a moderação barrar
  const livre = novo('form', 'vista-livre', menu), campo = novo('input', 'vista-campo', livre), aviso = novo('p', 'vista-aviso', menu);
  campo.type = 'text'; campo.maxLength = MAX_FALA; campo.placeholder = 'Escreva uma mensagem…'; campo.autocomplete = 'off'; campo.enterKeyHint = 'send'; campo.setAttribute('aria-label', 'Mensagem');
  const bEnviar = rotular(novo('button', 'chip principal vista-enviar', livre), 'enviar'); bEnviar.type = 'submit'; bEnviar.setAttribute('aria-label', 'Enviar'); const prontas = novo('div', 'frases-prontas', menu);
  aviso.hidden = true; aviso.setAttribute('role', 'alert');
  const avisar = msg => { aviso.textContent = msg; aviso.hidden = !msg; };
  const mostrarMenu = sim => { if (sim) avisarJanela(); menu.hidden = !sim; abrir.setAttribute('aria-expanded', sim); if (!sim) avisar(''); };
  mostrarMenu(false);
  abrir.addEventListener('click', () => { abrir.blur(); if (temGente) mostrarMenu(menu.hidden); else sozinho(); });
  const canto = novo('div', 'vista-papo', area); // assistindo ao filme: as falas de quem está fora da imagem
  const baloes = new Map(); // id → { el, ate }
  const apagar = id => { baloes.get(id)?.el.remove(); baloes.delete(id); };
  let ultima = 0;

  // frase pronta (n) ou texto livre; o balão de texto livre fica um pouco mais, para dar tempo de ler
  function falou(id, n, texto) {
    apagar(id);
    const t = texto || FRASES[n];
    if (!t) return;
    const el = novo('div', 'vista-balao', camada, t);
    const ms = DURA + (texto ? Math.min(6000, texto.length * 60) : 0); baloes.set(id, { el, ate: performance.now() + ms }); falando?.(id, ms);
  }
  const pode = () => performance.now() - ultima >= INTERVALO;
  FRASES.forEach((frase, n) => novo('button', 'chip', prontas, frase).addEventListener('click', () => {
    mostrarMenu(false);
    if (!pode()) return;
    ultima = performance.now(); falou(null, n); dizer(n);
  }));
  livre.addEventListener('submit', ev => {
    ev.preventDefault();
    const r = conferir(campo.value, MAX_FALA);
    if (r.erro !== undefined && !r.texto) { avisar(r.erro); return; }
    if (!pode()) { avisar('Calma! Espere um segundinho para falar de novo.'); return; }
    campo.value = ''; mostrarMenu(false);
    ultima = performance.now(); falou(null, null, r.texto); dizer(null, r.texto);
  });
  campo.addEventListener('input', () => avisar(''));

  const v = new THREE.Vector3();
  return {
    falou,
    // a cada quadro: perto = há alguém ao alcance; vendo = assistindo ao filme do coreto
    quadro(camera, perto, vendo) {
      if (temGente !== !!perto) { temGente = !!perto; abrir.classList.toggle('tem-gente', temGente); abrir.title = temGente ? 'Falar com quem está perto' : 'Ver quem está na praça'; } if (!perto && !menu.hidden) mostrarMenu(false);
      const W = camada.clientWidth, H = camada.clientHeight;
      for (const [id, b] of baloes) {
        const p = topo(id, v);
        if (!p || performance.now() > b.ate) { apagar(id); continue; }
        curvar(v.project(camera), camera);
        const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H;
        const fora = v.z > 1 || x < 0 || x > W || y < 0 || y > H || (vendo && (x < 90 || x > W - 90 || y < 90)), pai = vendo && fora ? canto : camada;
        if (b.el.parentNode !== pai) { pai.append(b.el); b.el.dataset.nome = id === null ? 'Você' : nome(id) || 'Visitante'; }
        b.el.hidden = fora && !vendo; if (pai === canto) { b.el.style.transform = ''; continue; }
        b.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%) translateY(${nome(id) ? -30 : -8}px)`; // o biquinho encosta na cabeça, ou no apelido quando há um;
      }
    },
    fechar() { mostrarMenu(false); for (const id of [...baloes.keys()]) apagar(id); },
  };
}
