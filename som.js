// O som da praça: brisa, passarinhos nas árvores, os passos do boneco e o sino da Matriz. Tudo gerado na hora pelo navegador
// (Web Audio), sem baixar áudio. O navegador só deixa tocar depois do primeiro toque na página; o botão 🔊 liga e desliga.
const CHAVE = 'jogo3d-som';
const lido = () => { try { return localStorage.getItem(CHAVE) === 'sim'; } catch { return false; } }; // desligado até a pessoa ligar
const sorte = (a, b) => a + Math.random() * (b - a);

// topo: a barra de botões; arvores: [{ x, y, z }], onde cantam os passarinhos; sino: { x, z }
export function som(topo, { arvores, sino }) {
  let ligado = lido(), ctx = null, geral, ar, passos, eco, ruido;
  let musica = false, pe = 0, canto = 0, quarto = null, abafado = null;
  const lugar = { x: 0, z: 0, dx: 1, dz: 0 }; // onde está o ouvido e para onde fica a direita dele

  const botao = document.createElement('button'); botao.type = 'button'; botao.className = 'chip vista-som'; topo.prepend(botao);
  const mostrar = () => { botao.textContent = ligado ? '🔊' : '🔇'; botao.title = ligado ? 'Desligar o som' : 'Ligar o som'; botao.setAttribute('aria-label', botao.title); };
  mostrar();

  function montar() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const limite = ctx.createDynamicsCompressor(); limite.connect(ctx.destination); // segura os picos
    geral = ctx.createGain(); geral.gain.value = musica ? .15 : .7; geral.connect(limite);
    ar = ctx.createBiquadFilter(); ar.type = 'lowpass'; ar.frequency.value = 18000; ar.connect(geral); // o que vem de fora: abafado dentro da igreja
    passos = ctx.createGain(); passos.connect(geral);
    ruido = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // eco da igreja: um estalo de ruído que some em 2 s
    const sala = ctx.createBuffer(2, ctx.sampleRate * 2, ctx.sampleRate);
    for (const c of [0, 1]) { const s = sala.getChannelData(c); for (let i = 0; i < s.length; i++) s[i] = (Math.random() * 2 - 1) * (1 - i / s.length) ** 3; }
    const reverbera = ctx.createConvolver(); reverbera.buffer = sala;
    eco = ctx.createGain(); eco.gain.value = 0; passos.connect(eco).connect(reverbera).connect(geral);
    // brisa: ruído grave que cresce e diminui devagar
    const vento = ctx.createBufferSource(), tom = ctx.createBiquadFilter(), forca = ctx.createGain(), onda = ctx.createOscillator(), quanto = ctx.createGain();
    vento.buffer = ruido; vento.loop = true; tom.type = 'lowpass'; tom.frequency.value = 420; forca.gain.value = .05; onda.frequency.value = .07; quanto.gain.value = .025;
    onda.connect(quanto).connect(forca.gain); vento.connect(tom).connect(forca).connect(ar); vento.start(); onda.start();
    canto = ctx.currentTime + 1;
  }
  // toca só com o som ligado e a página à vista
  function acertar() {
    if (!ctx) return;
    (ligado && !document.hidden ? ctx.resume() : ctx.suspend()).catch(() => { /* o navegador ainda não deixou: tenta no próximo toque */ });
  }
  const acordar = () => {
    if (!ligado) return;
    if (!ctx) { try { montar(); } catch (e) { console.warn('Sem som neste aparelho:', e); removeEventListener('click', acordar); removeEventListener('keydown', acordar); return; } }
    if (ctx.state !== 'running') acertar();
  };
  addEventListener('click', acordar); addEventListener('keydown', acordar);
  document.addEventListener('visibilitychange', acertar);
  botao.addEventListener('click', ev => {
    ev.stopPropagation(); ligado = !ligado; mostrar();
    try { localStorage.setItem(CHAVE, ligado ? 'sim' : 'nao'); } catch { /* navegação privada: vale só nesta visita */ }
    if (ligado) acordar(); else acertar();
  });

  // uma saída no lugar (x, z): mais baixa de longe e para o lado certo do fone
  function de(x, z, volume, alcance) {
    const dx = x - lugar.x, dz = z - lugar.z, d = Math.hypot(dx, dz) || 1, g = ctx.createGain(); g.gain.value = volume / (1 + d / alcance);
    if (ctx.createStereoPanner) { const lado = ctx.createStereoPanner(); lado.pan.value = (dx * lugar.dx + dz * lugar.dz) / d * .8; g.connect(lado).connect(ar); } else g.connect(ar);
    return g;
  }
  // um assobio de f1 a f2 (Hz)
  function pio(saida, t, dura, f1, f2) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dura);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + dura * .25); g.gain.linearRampToValueAtTime(0, t + dura);
    o.connect(g).connect(saida); o.start(t); o.stop(t + dura + .02);
  }
  function passarinho(t) {
    const a = arvores[Math.floor(Math.random() * arvores.length)]; if (!a) return;
    const s = de(a.x, a.z, .07, 14), tipo = Math.random(), f = sorte(.92, 1.08);
    if (tipo < .35) { pio(s, t, .16, 2500 * f, 2900 * f); pio(s, t + .24, .1, 2700 * f, 2600 * f); pio(s, t + .38, .3, 3300 * f, 2300 * f); } // bem-te-vi
    else if (tipo < .7) { const n = 3 + Math.floor(Math.random() * 4); for (let k = 0; k < n; k++) pio(s, t + k * .13, .08, 4600 * f, 3700 * f); } // piados
    else for (let k = 0; k < 12; k++) pio(s, t + k * .055, .045, (3900 + k * 45) * f, (4300 + k * 45) * f); // trinado
  }
  // uma badalada: os parciais de um sino de bronze, os agudos somem antes
  function badalada(t) {
    const s = de(sino.x, sino.z, .34, 45);
    for (const [r, v, dura] of [[.5, .35, 6], [1, .5, 4.5], [1.19, .35, 3.5], [1.5, .2, 2.8], [2, .4, 2.4], [2.74, .16, 1.4], [3.76, .1, .9]]) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 392 * r;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0005, t + dura);
      o.connect(g).connect(s); o.start(t); o.stop(t + dura);
    }
  }
  function pisada(t, dentro) {
    const f = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); f.buffer = ruido;
    b.type = 'bandpass'; b.Q.value = .9; b.frequency.value = (dentro ? 700 : 480) * sorte(.85, 1.2);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(sorte(.26, .36), t + .006); g.gain.exponentialRampToValueAtTime(.001, t + .11);
    f.connect(b).connect(g).connect(passos); f.start(t, Math.random() * 2, .13);
  }

  return {
    // o projetor do coreto está ligado: a praça fica baixinha para se ouvir a música
    musica(sim) { musica = sim; if (ctx) geral.gain.setTargetAtTime(sim ? .15 : .7, ctx.currentTime, .4); },
    // a cada quadro: a câmera, em que passada o boneco está e se ele está dentro da igreja
    quadro(camera, passada, dentro) {
      const agora = new Date(), q = agora.getHours() * 4 + Math.floor(agora.getMinutes() / 15), virou = quarto !== null && q !== quarto; quarto = q;
      const pisou = passada !== pe && passada > 0; pe = passada;
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime, m = camera.matrixWorld.elements;
      lugar.x = camera.position.x; lugar.z = camera.position.z; lugar.dx = m[0]; lugar.dz = m[2];
      if (dentro !== abafado) { abafado = dentro; ar.frequency.setTargetAtTime(dentro ? 700 : 18000, t, .3); eco.gain.setTargetAtTime(dentro ? .35 : 0, t, .3); }
      if (pisou) pisada(t, dentro);
      if (t >= canto) { passarinho(t + .05); canto = t + sorte(1.5, 6); }
      // o sino: as horas cheias pelo número da hora; nos outros quartos de hora, uma badalada
      if (virou) for (let k = 0, n = q % 4 ? 1 : q / 4 % 12 || 12; k < n; k++) badalada(t + .1 + k * 2.4);
    },
  };
}
