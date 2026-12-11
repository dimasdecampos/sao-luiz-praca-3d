// O roteiro do vídeo: roda dentro da página aberta com ?filme (filme/gravar.py) e anda o jogo um quadro de cada vez.
// Cenas: caminhada, olhar em volta, conversa com os figurantes, sentar no banco e sobrevoo da praça.
(() => {
  const F = window.__filme, { THREE, eu, figs, camera, controles, papo, largo } = F;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const suave = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const mistura = (a, b, k) => a + (b - a) * k;

  // o relógio do navegador é o do filme: os balões duram o tempo certo mesmo com cada quadro demorando para gravar
  let relogio = performance.now();
  performance.now = () => relogio;

  F.perfil({ nome: '', sexo: 0, pele: 1, cabelo: 2, estilo: 0, camisa: '#1d4fb8', calca: '#2f3d5c', saia: 0, chapeu: 1, tema: 1 });
  const dentroDaVista = document.querySelector('#vista');
  const veu = Object.assign(document.createElement('div'), {}), titulo = document.createElement('div');
  Object.assign(veu.style, { position: 'absolute', inset: 0, background: '#000', opacity: 1, zIndex: 20, pointerEvents: 'none' });
  Object.assign(titulo.style, { position: 'absolute', left: 0, right: 0, bottom: '12%', textAlign: 'center', zIndex: 21, pointerEvents: 'none', color: '#fff', font: '700 44px "Plus Jakarta Sans", system-ui, sans-serif', textShadow: '0 2px 12px rgba(0,0,0,.7)', opacity: 0 });
  dentroDaVista.append(veu, titulo);
  const texto = (t, sub) => { titulo.innerHTML = `${t}<div style="font-weight:500;font-size:22px;margin-top:6px">${sub || ''}</div>`; };

  // ---- ajudas de câmera ----
  const OLHOS = 1.5;
  // volta para a câmera que segue o boneco: a d metros dele, atrás e um pouco acima
  function seguir(d, elev = .3) {
    F.livre = null; F.boneco = true;
    const az = eu.rumo + Math.PI;
    controles.target.copy(eu.posicao).setY(eu.posicao.y + OLHOS);
    camera.position.copy(controles.target).add(V(Math.sin(az) * d, d * elev, Math.cos(az) * d));
  }
  const olhar = (alvo, de) => { camera.position.copy(de); camera.up.set(0, 1, 0); camera.lookAt(alvo); };
  const nasPontas = (curva, u) => curva.getPoint(Math.min(.9999, Math.max(0, u)));

  // ---- andar por uma lista de pontos ----
  let fila = [];
  const andando = () => fila.length || eu.movendo;
  const andar = () => { if (!eu.movendo && fila.length) eu.ir(...fila.shift()); };

  const gente = figs.gente, zé = gente[0], maria = gente[1];
  const face = (b, ate) => { const g = Math.atan2(ate.x - b.posicao.x, ate.z - b.posicao.z); b.olhar(g); };
  const dizer = (quem, t) => papo.falou(quem, null, t);
  let banco = null;

  // ---- as cenas: ini() ao começar; q(tc, dt) a cada quadro, devolve true quando termina ----
  const cenas = [
    { // 1. caminhada pela praça, a câmera atrás do boneco
      ini() {
        fila = [[10, 14], [17, 3], [10, -7], [-2, -8]];
        const d = V().subVectors(camera.position, controles.target).setLength(7); camera.position.copy(controles.target).add(d);
        texto('São Luiz do Paraitinga', 'Praça Dr. Oswaldo Cruz em 3D');
      },
      q(tc) { andar(); return tc > 3 && !andando() || tc > 16; },
    },
    { // 2. olhando em volta: os olhos do boneco, uma volta inteira devagar, com uma olhada para o alto
      dur: 14,
      ini() { this.y0 = eu.rumo; F.boneco = false; },
      q(tc) {
        const u = suave(tc / this.dur), y = this.y0 - Math.PI * 2 * u, p = .04 + .3 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, (tc - 3) / 8))), 2);
        F.livre = c => olhar(V(eu.posicao.x + Math.sin(y) * Math.cos(p), eu.posicao.y + 1.62 + Math.sin(p), eu.posicao.z + Math.cos(y) * Math.cos(p)), V(eu.posicao.x, eu.posicao.y + 1.62, eu.posicao.z));
        return tc > this.dur;
      },
    },
    { // 3. vai até o casal conversando, cumprimenta e puxa assunto
      ini() {
        F.boneco = true; seguir(6.5); figs.pausar(true);
        const a = zé.b.posicao, h = eu.posicao, d = Math.hypot(a.x - h.x, a.z - h.z) || 1;
        fila = [[a.x - (a.x - h.x) / d * 1.9, a.z - (a.z - h.z) / d * 1.9]];
        this.chegou = null; this.lado = 1;
      },
      q(tc) {
        andar();
        if (this.chegou === null && !andando() && tc > 1) {
          this.chegou = tc; face(eu, zé.b.posicao); face(zé.b, eu.posicao); face(maria.b, eu.posicao);
          const m = V((eu.posicao.x + zé.b.posicao.x) / 2, 0, (eu.posicao.z + zé.b.posicao.z) / 2), ang = Math.atan2(zé.b.posicao.x - eu.posicao.x, zé.b.posicao.z - eu.posicao.z);
          this.m = m; this.ang = ang;
          // a câmera fica do lado do coreto, olhando para as casas atrás dos dois
          const lon = l => Math.hypot(m.x + Math.sin(ang + Math.PI / 2 * l) * 4.4 - 1.5, m.z + Math.cos(ang + Math.PI / 2 * l) * 4.4 - 5);
          this.lado = lon(1) <= lon(-1) ? 1 : -1;
        }
        if (this.chegou === null) return false;
        const k = tc - this.chegou;
        const falas = [[.6, null, 0], [3, 'fig0', 'Opa! Bom dia, moço!'], [6.3, null, 'Que praça bonita, hein?'], [9.4, 'fig1', 'É a mais bonita do Vale!'], [12.4, null, 'Vou sentar um pouco. Tchau! 👋']];
        for (const f of falas) if (!f[3] && k >= f[0]) { f[3] = 1; if (f[1] === null && f[2] === 0) papo.falou(null, 0); else if (f[1] === null) papo.falou(null, null, f[2]); else dizer(f[1], f[2]); }
        const g = this.ang + Math.PI / 2 * this.lado + (k / 16 - .5) * .7, m = this.m, y = Math.max(eu.posicao.y, zé.b.posicao.y);
        F.livre = c => olhar(V(m.x, y + 1.45, m.z), V(m.x + Math.sin(g) * 4.4, y + 1.55, m.z + Math.cos(g) * 4.4));
        if (k > 15.5) { figs.pausar(false); face(zé.b, maria.b.posicao); face(maria.b, zé.b.posicao); return true; }
        return false;
      },
    },
    { // 4. senta no banco mais perto que estiver vazio; depois a câmera dá uma volta em frente a ele
      ini() {
        seguir(6);
        const h = eu.posicao, livres = largo.bancos.filter((b, i) => ![-.4, .4].some(u => figs.ocupado.has(`${i}:${u}`)));
        banco = livres.sort((a, b) => Math.hypot(a.c[0] - h.x, a.c[1] - h.z) - Math.hypot(b.c[0] - h.x, b.c[1] - h.z))[0];
        eu.sentar(banco, 0);
        // a volta da câmera em frente ao banco: escolhe o lado e o ponto de partida onde nada (pedestal do busto, tronco) fica no caminho
        const base = Math.atan2(banco.frente[0], banco.frente[1]);
        let melhor = -1;
        for (const sinal of [1, -1]) for (let desvio = -1.2; desvio <= 1.2; desvio += .15) {
          let folga = Infinity;
          for (let u = 0; u <= 1; u += .05) {
            const g = base + desvio + sinal * u * .9, x = banco.c[0] + Math.sin(g) * 4.2, z = banco.c[1] + Math.cos(g) * 4.2;
            for (const o of largo.obstaculos) folga = Math.min(folga, Math.hypot(x - o.x, z - o.z) - o.r);
          }
          if (folga > melhor) { melhor = folga; this.sinal = sinal; this.desvio = desvio; }
        }
      },
      q(tc) {
        if (tc < 7.5) return false;
        const g = Math.atan2(banco.frente[0], banco.frente[1]) + this.desvio + this.sinal * (tc - 7.5) * .12, p = eu.posicao;
        F.boneco = true; F.livre = c => olhar(V(p.x, p.y + .85, p.z), V(p.x + Math.sin(g) * 4.2, p.y + 1.7, p.z + Math.cos(g) * 4.2));
        return tc > 15;
      },
    },
    { // 5. sobrevoo: sobe do banco, rodeia a praça, passa pela Matriz e abre para a vila
      dur: 26,
      ini() {
        const p = eu.posicao.clone();
        this.pos = new THREE.CatmullRomCurve3([V(p.x + 3.2, p.y + 2.2, p.z + 3.2), V(p.x + 4, p.y + 9, p.z + 14), V(-30, 26, 22), V(-26, 34, -26), V(8, 46, -36), V(40, 40, -12), V(66, 30, 12), V(70, 24, 36), V(58, 38, 66), V(24, 70, 96), V(-20, 105, 110)], false, 'centripetal');
        this.alvo = new THREE.CatmullRomCurve3([V(p.x, p.y + .9, p.z), V(p.x, p.y + 2, p.z), V(-6, 0, 6), V(0, 0, 5), V(6, 0, 6), V(20, 4, 12), V(40, 8, 22), V(44, 10, 22), V(36, 2, 18), V(16, 0, 10), V(10, 0, 8)], false, 'centripetal');
      },
      q(tc) {
        const u = Math.min(1, tc / this.dur), k = u < .5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u); // sai devagar e chega devagar
        const de = nasPontas(this.pos, k), ate = nasPontas(this.alvo, k);
        F.livre = c => olhar(ate, de);
        return tc > this.dur;
      },
    },
  ];

  let atual = -1, tc = 0, tempo = 0, acabou = false;
  const comecar = n => { atual = n; tc = 0; cenas[n].ini(); cenas[n].q(0, 0); };
  window.__roteiro = {
    // avança um quadro (dt em segundos); devolve true quando o filme acabou
    frame(dt) {
      relogio += dt * 1000; tempo += dt; tc += dt;
      if (atual < 0) comecar(0);
      const c = cenas[atual];
      if (c.q(tc, dt) === true) { if (atual === cenas.length - 1) acabou = true; else comecar(atual + 1); }
      const ultima = atual === cenas.length - 1 ? cenas[atual] : null;
      const fecha = ultima ? suave((tc - (ultima.dur - 2)) / 2) : 0;
      veu.style.opacity = String(Math.max(1 - suave(tempo / 1.6), fecha));
      titulo.style.opacity = String(atual === 0 ? suave((tempo - .6) / 1) * (1 - suave((tempo - 5.5) / 1)) : fecha > .3 ? suave((fecha - .3) / .4) : 0);
      if (ultima && fecha > .3) texto('São Luiz do Paraitinga em 3D', '3d.slparaitinga.com');
      F.passo(dt);
      return acabou;
    },
    // teste: pula direto para a cena n
    pular: n => comecar(n),
    estado: () => ({ cena: atual, tc, tempo }),
  };
})();
