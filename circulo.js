// O círculo no ar: fotos (exposicao.js) ou painéis (rio.js) flutuando em volta do boneco, 360 graus, com a visão dentro do círculo.
// O boneco e a câmera ficam parados: arrastando (ou nas setas, ou na roda do mouse) é o anel que gira e traz os outros; o tocado vem para a frente, grande. A praça fica esmaecida atrás. Só quem abriu vê.
import * as THREE from 'three';
import { rotular } from './icones.js';

const CAMADA = 5; // desenhado depois da praça, por cima dela (fundo.js usa outra camada)
const POR_VOLTA = 36, RAIO = 5.2, VISAO = 3.6; // peças em cada volta; metros do boneco às peças e à câmera (dentro do círculo)
const NO_GLOBO = 96, BAIXO = -.26, ALTO = .42, LADO = 2.3; // o globo de quadrados: quantos por vez, de que altura a que altura vai (radianos, a partir dos olhos) e o maior lado (m)
const ANEL = 4.9; // metros do boneco às plaquinhas das categorias
const MIUDA = matchMedia('(pointer: coarse)').matches ? 192 : 256; // pixels do lado menor de cada miniatura na memória da placa

// eu(): o boneco { posicao, grupo }
export function circulo(cena, area, renderer, { eu }) {
  const novo = (tag, classe, pai, texto = '') => { const el = document.createElement(tag); el.className = classe; el.textContent = texto; if (tag === 'button') el.type = 'button'; pai.append(el); return el; };
  const holo = new THREE.Group(); holo.visible = false; cena.add(holo);
  const veu = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), new THREE.ShaderMaterial({ // esmaece a praça; o boneco é desenhado de novo por cima
    uniforms: { k: { value: 0 } }, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor,
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform float k; void main() { gl_FragColor = vec4(.13, .11, .09, k * .66); }' }));
  veu.frustumCulled = false; veu.renderOrder = -10; holo.add(veu);
  const papel = () => new THREE.ShaderMaterial({
    uniforms: { foto: { value: null }, k: { value: 0 }, claro: { value: 1 }, razao: { value: 1.5 }, imagem: { value: 1.5 }, canto: { value: .025 }, lado: { value: 1 }, curva: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec2 u; uniform float lado, curva; // a peça acompanha a curva do anel. lado: a largura dela (m); curva: 1 / raio
      void main() { u = uv; vec3 q = position; if (curva > .001) { float a = q.x * lado * curva; q.x = sin(a) / (curva * lado); q.z = (1. - cos(a)) / curva; } gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.); }`,
    fragmentShader: `uniform sampler2D foto; uniform float k, claro, razao, imagem, canto; varying vec2 u;
      void main() { // os cantos levemente arredondados
        vec2 q = abs((u - .5) * vec2(razao, 1.)) - vec2(razao, 1.) * .5 + canto; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - canto, aa = fwidth(d) + .0005;
        vec2 c = imagem > razao ? vec2(razao / imagem, 1.) : vec2(1., imagem / razao); // a peça mostra o meio da imagem, sem esticar; nas em pé, um pouco mais do alto
        gl_FragColor = vec4(texture2D(foto, (u - .5) * c + .5 + vec2(0., (1. - c.y) * .15)).rgb * claro, smoothstep(aa, -aa, d) * k);
        #include <colorspace_fragment>
      }` });
  const plano = new THREE.PlaneGeometry(1, 1, 12, 1), fichas = Array.from({ length: NO_GLOBO }, (_, i) => { const o = new THREE.Mesh(plano, papel()); o.userData = { i, k: 0, z: 0, luz: 0, item: null, vem: null, espera: 0, n: -1 }; o.visible = false; holo.add(o); return o; });
  const placas = []; // as categorias, girando com as fotos: malhas iguais às delas, com o nome desenhado
  holo.traverse(o => o.layers.set(CAMADA));

  // ---------- os botões ----------
  const barra = novo('div', 'circulo-barra', area); barra.hidden = true; barra.setAttribute('role', 'group');
  const legenda = novo('p', 'circulo-legenda', barra); legenda.setAttribute('aria-live', 'polite');
  const bAntes = rotular(novo('button', 'chip', barra), 'antes'), conta = novo('span', 'circulo-conta', barra), bDepois = rotular(novo('button', 'chip', barra), 'depois');
  const link = novo('a', 'chip', barra); link.target = '_blank'; link.rel = 'noopener';
  const bFechar = rotular(novo('button', 'chip', barra), 'fechar', 'Fechar');
  const filtros = novo('div', 'circulo-filtros', area); filtros.hidden = true; filtros.setAttribute('role', 'group'); filtros.setAttribute('aria-label', 'Categorias');
  const grande = novo('img', 'circulo-grande', area); grande.alt = ''; grande.hidden = true; grande.draggable = false;
  const clarao = novo('div', 'circulo-clarao', area); clarao.hidden = true; clarao.addEventListener('animationend', () => { clarao.hidden = true; });

  // ---------- as imagens ----------
  const texturas = new Map(); // endereço → textura; as peças desenhadas aqui (item.textura) são de quem as fez
  function textura(f) {
    if (f.textura) return f.textura;
    if (!texturas.has(f.mini)) { const t = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texturas.set(f.mini, t); baixar(f.mini, t); }
    return texturas.get(f.mini);
  }
  async function baixar(url, t) { // encolhida antes de ir para a placa: o globo cheio cabe no celular
    try {
      const img = new Image(); img.crossOrigin = 'anonymous'; img.src = url; baixando++; try { await img.decode(); } finally { baixando--; } if (texturas.get(url) !== t) return;
      const e = Math.min(1, MIUDA / Math.min(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * e); c.height = Math.round(img.height * e); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      t.image = c; t.needsUpdate = true; t.userData.pronta = true;
    } catch { setTimeout(() => { if (texturas.get(url) === t) texturas.delete(url); }, 10e3); } // não veio: tenta de novo daqui a pouco
  }
  function limpar() { // solta da memória as que não estão no ar nem vão entrar
    const usa = new Set(fichas.flatMap(o => [o.userData.item?.mini, o.userData.vem?.mini])); for (const [k, t] of texturas) if (!usa.has(k)) { t.dispose(); texturas.delete(k); }
  }

  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let modo = {}, itens = [], aberta = false, brilho = 0, tempo = 0, volta = 0, pagina = 0, foco = -1, pedido = 0; // volta: a distância da câmera antes de abrir
  let ajeita = 0, preso = false, sobre = null, base = null, giro = 0, entra = 0, embalo = 0, seta = 0, vez = 0; // base: para onde a pessoa olhava ao abrir (a primeira peça fica ali); giro: quanto o anel já rodou; entra: a volta da chegada; embalo: a velocidade dele (rad/s)
  let desloca = 0, baixando = 0; // desloca: quanto as fotos estão giradas em relação às categorias
  let cheia = true; // as peças dão a volta inteira
  const porVez = () => (modo.globo ? NO_GLOBO : POR_VOLTA), paginas = () => Math.max(1, Math.ceil(itens.length / porVez()));
  function escrever() {
    const f = itens[foco], n = paginas();
    const dizer = f ? f.titulo : itens.length ? modo.dica : modo.espera(); if (legenda.textContent !== dizer) legenda.textContent = dizer;
    bAntes.hidden = bDepois.hidden = conta.hidden = f ? itens.length < 2 : n < 2; conta.textContent = f ? `${foco + 1} de ${itens.length}` : `${pagina + 1} de ${n}`;
    const l = f?.link || modo.link; link.hidden = !l; if (l) { link.href = l; rotular(link, 'fora', (f?.textoLink || modo.textoLink).replace(/^\W+/, '')); }
    filtros.hidden = !aberta || !!f || filtros.childElementCount < 2; rotular(bFechar, f ? 'desfazer' : 'fechar', f ? 'Voltar' : 'Fechar'); bAntes.setAttribute('aria-label', f ? 'Anterior' : 'Página anterior'); bDepois.setAttribute('aria-label', f ? 'Próxima' : 'Próxima página');
  }
  // as categorias: só trocam quais peças entram no anel (cada página continua com no máximo POR_VOLTA imagens carregadas)
  function filtrar() {
    const l = modo.filtros?.() || []; filtros.replaceChildren(); emplacar(l);
    for (const c of l) { const b = novo('button', 'chip', filtros, c.nome); novo('small', '', b, String(c.n)); b.setAttribute('aria-pressed', String(!!c.ativo)); b.addEventListener('click', () => { trocar(c); [...filtros.children].find(x => x.firstChild.data === c.nome)?.focus(); }); }
  }
  function trocar(c) { if (c.ativo) return; modo.escolher(c.nome); itens = modo.itens(); foco = -1; sobre = null; filtrar(); paginar(0); }
  function emplacar(l) {
    const letra = getComputedStyle(area).fontFamily, A = 96, medidas = [];
    l.forEach((c, i) => {
      let o = placas[i]; if (!o) { o = new THREE.Mesh(plano, papel()); o.userData = { k: 0, luz: 0 }; o.visible = false; o.renderOrder = 5; o.material.uniforms.canto.value = .5; o.layers.set(CAMADA); holo.add(o); placas.push(o); }
      const tela = document.createElement('canvas'), g = tela.getContext('2d'), forte = `700 46px ${letra}`, fraca = `700 34px ${letra}`; g.font = forte; const w = g.measureText(c.nome).width; g.font = fraca; const n = String(c.n), w2 = g.measureText(n).width;
      tela.width = Math.ceil(w + w2 + 92); tela.height = A; g.fillStyle = c.ativo ? '#1d1b18' : '#fff'; g.fillRect(0, 0, tela.width, A); g.textBaseline = 'middle'; g.fillStyle = c.ativo ? '#fff' : '#1d1b18'; g.font = forte; g.fillText(c.nome, 38, A / 2 + 2); g.globalAlpha = .62; g.font = fraca; g.fillText(n, 54 + w, A / 2 + 3);
      const t = new THREE.CanvasTexture(tela), u = o.material.uniforms; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; u.foto.value?.dispose(); u.foto.value = t; u.razao.value = u.imagem.value = tela.width / A; o.userData.filtro = c; medidas.push(tela.width / A);
    });
    for (const o of placas.splice(l.length)) { o.material.uniforms.foto.value?.dispose(); o.material.dispose(); holo.remove(o); }
    // juntas, em volta da primeira: metade segue para a direita e metade para a esquerda, com o mesmo vão
    const volta = 2 * Math.PI * ANEL, soma = medidas.reduce((s, x) => s + x, 0), alt = Math.min(.4, volta * .94 / Math.max(1, soma)), vao = Math.min(.12, (volta - soma * alt) / Math.max(1, l.length));
    let dir = medidas[0] * alt / 2 + vao, esq = -dir; const por = (o, meio) => { o.userData.alt = alt; o.userData.a = -meio / ANEL; };
    if (placas.length) por(placas[0], 0);
    for (let i = 1, j = placas.length - 1; i <= j;) { if (dir <= -esq) { const w = medidas[i] * alt; por(placas[i++], dir + w / 2); dir += w + vao; } else { const w = medidas[j] * alt; por(placas[j--], esq - w / 2); esq -= w + vao; } }
  }
  // o globo: m quadrados iguais em fileiras, as de cima mais fechadas, do maior tamanho que couber. Poucos: não dão a volta, ficam juntos na frente
  function globo(m) {
    let melhor = { lado: 0 };
    for (let n = 1; n <= 6; n++) {
      const v = Math.min(LADO, (ALTO - BAIXO) * RAIO / n), meio = n === 1 ? .16 : n === 2 ? .24 : (ALTO + BAIXO) / 2, alturas = Array.from({ length: n }, (_, k) => meio + ((n - 1) / 2 - k) * v / RAIO), soma = alturas.reduce((s, e) => s + Math.cos(e), 0);
      const lado = Math.min(v, 2 * Math.PI * RAIO * soma / m) * .93; if (lado > melhor.lado + .01) melhor = { lado, alturas, soma };
    }
    const lugares = [], { lado, alturas, soma } = melhor; let de = 0, conta = 0;
    alturas.forEach((e, k) => {
      conta += Math.cos(e); const ate = Math.round(m * conta / soma), na = ate - de, r = RAIO * Math.cos(e), volta = 2 * Math.PI / na, passo = Math.min(volta, lado * 1.1 / r); de = ate; if (k === 0) cheia = volta < passo * 1.6;
      for (let j = 0; j < na; j++) lugares.push({ a: cheia ? -(j + (k % 2) / 2) * volta : ((na - 1) / 2 - j) * passo, y: 1.75 + RAIO * Math.sin(e), r, larg: lado, alt: lado, espera: j * .02 + k * .08 });
    });
    return lugares;
  }
  // as peças da página dão a volta inteira: até 12 numa fileira só; mais que isso, em duas ou três
  function paginar(n, ja = false) {
    pagina = (n + paginas()) % paginas(); const de = pagina * porVez(), m = Math.min(porVez(), itens.length - de), lugares = modo.globo && m ? globo(m) : null, linhas = m > 24 ? 3 : m > 12 ? 2 : 1, colunas = Math.ceil(m / linhas);
    if (!lugares) cheia = true; else if (!cheia && !ja) embalo = 0; if (!ja) desloca = -giro; // a primeira fica na frente, sem mexer nas categorias
    for (const o of fichas) {
      const d = o.userData, vale = d.i < m, linha = Math.floor(d.i / colunas), na = linha < linhas - 1 ? colunas : m - colunas * (linhas - 1); // na: quantas há na fileira dela (a última pode ter menos: abre o espaço)
      d.vem = vale ? itens[de + d.i] : null; d.n = vale ? de + d.i : -1; d.espera = ja ? 0 : (d.i % colunas) * .04 + linha * .1;
      if (vale && lugares) { Object.assign(d, lugares[d.i]); if (ja) d.espera = 0; }
      else if (vale) { d.r = RAIO; d.a = -((d.i % colunas) / Math.max(na, modo.minimo || 0) * Math.PI * 2 + (linha % 2) * Math.PI / colunas); d.y = linhas === 1 ? 2.7 : linhas === 2 ? 2.95 - linha * 1.8 : 3.5 - linha * 1.38; d.larg = linhas === 1 ? 3.4 : 2.3; d.alt = linhas === 1 ? 2.4 : linhas === 2 ? 1.65 : 1.28; if (colunas > 8 && linhas === 1) d.larg = 2.5; }
      if (ja) por(o);
    }
    limpar(); escrever();
  }
  function por(o) { const d = o.userData; d.item = d.vem; if (d.item) o.material.uniforms.imagem.value = d.item.razao; }
  function focar(i) { // a peça i vem para a frente; -1: volta para o lugar dela
    pedido++; grande.hidden = true; grande.classList.remove('veio'); grande.removeAttribute('src');
    foco = i < 0 || !itens.length ? -1 : (i + itens.length) % itens.length;
    if (foco >= 0) {
      if (Math.floor(foco / porVez()) !== pagina) paginar(Math.floor(foco / porVez()), true);
      const este = pedido, f = itens[foco], src = typeof f.grande === 'function' ? f.grande() : f.grande, img = new Image(); img.onload = () => { if (este === pedido) { grande.src = src; grande.alt = f.titulo; } }; img.src = src; // a imagem inteira, nítida, entra por cima da que voou até ali
    }
    escrever();
  }
  // o que mostrar. quem: { itens(), minimo (com menos peças que isso, elas não se espalham pela volta inteira), dica, espera() (o que dizer sem nada para mostrar), link, textoLink, nome, flash, passeia (roda devagar sozinho), globo (todas em quadrado, enchendo a volta; a escolhida abre inteira), filtros() → [{ nome, n, ativo }] e escolher(nome) (as categorias, girando embaixo das peças) }
  function abrir(quem, distancia) {
    if (aberta) return; aberta = true; modo = quem; itens = quem.itens(); volta = Math.min(15, distancia || 9); ajeita = 1.6; base = null; giro = embalo = seta = 0; entra = parado ? 0 : -.9;
    cena.traverse(o => { if (o.isLight) o.layers.enable(CAMADA); });
    holo.visible = true; barra.hidden = false; barra.setAttribute('aria-label', quem.nome); area.classList.add('circulo-aberto'); clarao.hidden = !quem.flash; document.activeElement?.blur();
    for (const o of fichas) { o.userData.k = o.userData.z = 0; o.userData.item = null; o.visible = false; } foco = -1; filtrar(); paginar(0);
  }
  function fechar() { if (!aberta) return; focar(-1); dedo = null; aberta = false; sobre = null; ajeita = 1.2; barra.hidden = filtros.hidden = true; area.classList.remove('circulo-aberto'); renderer.domElement.style.cursor = ''; for (const o of fichas) { o.userData.vem = null; o.userData.espera = 0; } }
  const passar = s => (foco >= 0 ? focar(foco + s) : paginar(pagina + s)), sair = () => (foco >= 0 ? focar(-1) : fechar());
  bAntes.addEventListener('click', () => passar(-1)); bDepois.addEventListener('click', () => passar(1)); bFechar.addEventListener('click', sair); grande.addEventListener('click', () => focar(-1));
  addEventListener('keydown', ev => { // antes das setas que andam com o boneco
    if (!aberta || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.key === 'Escape') sair(); else if (foco >= 0 && ev.key === 'ArrowLeft') passar(-1); else if (foco >= 0 && ev.key === 'ArrowRight') passar(1);
    else if (/^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(ev.code)) { if (/Left|KeyA/.test(ev.code)) seta = -1; else if (/Right|KeyD/.test(ev.code)) seta = 1; } // o boneco não anda: as setas giram o anel
    else return;
    ev.preventDefault(); ev.stopImmediatePropagation();
  }, true);
  addEventListener('keyup', ev => { if (/^(ArrowLeft|ArrowRight|KeyA|KeyD)$/.test(ev.code)) seta = 0; }); addEventListener('blur', () => { seta = 0; });
  // arrastar gira o anel junto com o dedo, e ele ainda segue um pouco depois de solto
  let dedo = null; const tela = renderer.domElement, porPixel = () => 1.76 / Math.max(1, area.clientHeight); // rad por pixel: a peça da frente anda o mesmo que o dedo
  tela.addEventListener('pointerdown', ev => { if (!aberta || foco >= 0 || dedo) return; dedo = { id: ev.pointerId, x: ev.clientX, t: ev.timeStamp }; embalo = 0; try { tela.setPointerCapture(ev.pointerId); } catch { /* o toque já acabou */ } });
  tela.addEventListener('pointermove', ev => { if (!dedo || ev.pointerId !== dedo.id) return; const a = -(ev.clientX - dedo.x) * porPixel(), dt = Math.max(1, ev.timeStamp - dedo.t) / 1000; giro += a; embalo += (a / dt - embalo) * .4; dedo.x = ev.clientX; dedo.t = ev.timeStamp; });
  for (const fim of ['pointerup', 'pointercancel']) tela.addEventListener(fim, ev => { if (dedo?.id !== ev.pointerId) return; if (ev.timeStamp - dedo.t > 90) embalo = 0; embalo = Math.max(-4, Math.min(4, embalo)); dedo = null; });
  tela.addEventListener('wheel', ev => { if (aberta && foco < 0) embalo = Math.max(-3, Math.min(3, embalo + (ev.deltaY || ev.deltaX) * .006)); }, { passive: true });

  const mira = new THREE.Raycaster(); mira.layers.set(CAMADA);
  const qual = raio => { mira.ray.copy(raio); return mira.intersectObjects([...placas, ...fichas].filter(o => o.visible && o.userData.k > .5), false)[0]?.object || null; };
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), p1 = new THREE.Vector3(), p2 = new THREE.Vector3(), olha = new THREE.Vector3(), m4 = new THREE.Matrix4(), cima = new THREE.Vector3(0, 1, 0), esf = new THREE.Spherical();
  const suave = k => k * k * (3 - 2 * k), ate = (a, b, passo) => (a < b ? Math.min(b, a + passo) : Math.max(b, a - passo));
  // onde a imagem grande fica na tela (pixels), acima da barra
  function lugar(razao, W, H) { const topo = 20, sobra = H - topo - (barra.offsetHeight || 100) - 40, w = Math.min(W * .94, sobra * razao), h = w / razao; return { x: (W - w) / 2, y: topo + (sobra - h) / 2, w, h }; }

  // desenha a camada do círculo por cima da praça já desenhada
  function pintar(camera) {
    const antes = camera.layers.mask, limpa = renderer.autoClear; camera.layers.set(CAMADA); renderer.autoClear = false; cena.matrixWorldAutoUpdate = false;
    renderer.clearDepth(); renderer.render(cena, camera);
    cena.matrixWorldAutoUpdate = true; renderer.autoClear = limpa; camera.layers.mask = antes;
  }

  // ---------- para o vídeo (video.js): o que estava no ar em cada instante, anotado na filmagem e desenhado de novo na montagem, com malhas próprias ----------
  // cada peça: lugar (3), giro (4), largura, altura, curva, quanto aparece, claridade e quanto já veio para a frente
  function fita() {
    const t = [], cenas = [], malhas = new Map(), grandes = new Map(), v = new Float32Array(13); let i = 0, grupo = null, fundo = null;
    const anotada = o => { const s = o.userData, u = o.material.uniforms; return { foto: u.foto.value, razao: u.imagem.value, item: s.item || null, v: Float32Array.of(...s.cru, u.k.value, u.claro.value, s.z || 0) }; };
    const malha = o => {
      if (!malhas.has(o)) { const m = new THREE.Mesh(plano, papel()), placa = !!o.userData.filtro; m.material.uniforms.canto.value = placa ? .5 : .025; m.userData.ordem = placa ? 5 : 0; m.frustumCulled = false; m.layers.set(CAMADA); grupo.add(m); malhas.set(o, m); }
      return malhas.get(o);
    };
    return {
      anotar(s) {
        if (t.length && s - t[t.length - 1] < .03) return; t.push(s);
        cenas.push(holo.visible && brilho ? { k: veu.material.uniforms.k.value, pecas: new Map([...placas, ...fichas].filter(o => o.visible && o.userData.cru && o.material.uniforms.foto.value).map(o => [o, anotada(o)])) } : null);
      },
      // antes de montar: as fotos que foram abertas, em tamanho grande (sem elas, vai a miniatura)
      async preparar() {
        const abertas = new Set(); for (const c of cenas) if (c) for (const { item, v: x } of c.pecas.values()) if (x[12] > 0 && item && !item.textura) abertas.add(item);
        await Promise.all([...abertas].map(item => Promise.race([new Promise(ok => setTimeout(ok, 12e3)), (async () => {
          try {
            const img = new Image(); img.crossOrigin = 'anonymous'; img.src = typeof item.grande === 'function' ? item.grande() : item.grande; await img.decode();
            const e = Math.min(1, 1920 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * e); c.height = Math.round(img.height * e); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; grandes.set(item, x);
          } catch { /* fica a miniatura */ }
        })()])));
      },
      // por cima da praça, o círculo como estava no segundo s
      desenhar(s, camera) {
        if (!t.length) return; while (i < t.length - 1 && t[i + 1] <= s) i++; while (i > 0 && t[i] > s) i--;
        const f = i < t.length - 1 ? Math.min(1, Math.max(0, (s - t[i]) / (t[i + 1] - t[i]))) : 0, a = cenas[i], b = f ? cenas[i + 1] : a, perto = f < .5 ? a : b; if (!a && !b) return;
        if (!grupo) { grupo = new THREE.Group(); fundo = new THREE.Mesh(veu.geometry, veu.material.clone()); fundo.frustumCulled = false; fundo.renderOrder = -10; fundo.layers.set(CAMADA); grupo.add(fundo); cena.add(grupo); }
        fundo.material.uniforms.k.value = (a?.k || 0) * (1 - f) + (b?.k || 0) * f; for (const m of malhas.values()) m.visible = false;
        for (const o of new Set([...(a?.pecas.keys() || []), ...(b?.pecas.keys() || [])])) {
          const x = a?.pecas.get(o), y = b?.pecas.get(o), juntas = x && y && x.foto === y.foto, d = juntas ? x : perto?.pecas.get(o); if (!d) continue;
          v.set(d.v); if (juntas) { const vira = x.v[3] * y.v[3] + x.v[4] * y.v[4] + x.v[5] * y.v[5] + x.v[6] * y.v[6] < 0 ? -1 : 1; for (let n = 0; n < 13; n++) v[n] = x.v[n] * (1 - f) + y.v[n] * f * (n > 2 && n < 7 ? vira : 1); }
          const m = malha(o), u = m.material.uniforms, z = suave(v[12]); let lado = v[7], altura = v[8]; m.visible = true; m.position.fromArray(v); m.quaternion.fromArray(v, 3).normalize();
          if (z > 0) { // a escolhida enche o quadro do vídeo: nele não há a barra de botões
            const D = 1.4, e = 2 * D * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), h = Math.min(.92, camera.aspect * .94 / d.razao) * e;
            p2.set(0, 0, -D).applyQuaternion(camera.quaternion).add(camera.position); m.position.lerp(p2, z); m.quaternion.slerp(camera.quaternion, z); lado += (h * d.razao - lado) * z; altura += (h - altura) * z;
          }
          m.scale.set(lado, altura, 1); m.renderOrder = z > 0 ? 10 : m.userData.ordem; m.material.depthTest = !z;
          u.foto.value = (z > 0 && grandes.get(d.item)) || d.foto; u.imagem.value = d.razao; u.razao.value = lado / altura; u.lado.value = lado; u.curva.value = v[9] * (1 - z); u.k.value = v[10]; u.claro.value = v[11];
        }
        const estava = holo.visible; holo.visible = false; grupo.visible = true; grupo.updateMatrixWorld(true); pintar(camera); holo.visible = estava; grupo.visible = false;
      },
      fechar() { // solta tudo da placa de vídeo; o que ainda estiver no ar volta para ela sozinho
        for (const c of cenas) if (c) for (const { foto } of c.pecas.values()) foto.dispose();
        for (const x of grandes.values()) x.dispose(); for (const m of malhas.values()) m.material.dispose(); fundo?.material.dispose(); if (grupo) cena.remove(grupo); grupo = null; malhas.clear(); grandes.clear(); t.length = cenas.length = 0;
      },
    };
  }

  return {
    abrir, fechar, fita, get aberta() { return aberta; },
    mudou(quem) { if (aberta && modo === quem) { const n = foco; itens = quem.itens(); filtrar(); paginar(pagina, true); if (n >= 0 && itens[n]) focar(n); } }, // chegaram as fotos ou uma leitura nova
    tocar(raio) { if (foco >= 0) { focar(-1); return; } const o = qual(raio); if (o?.userData.filtro) trocar(o.userData.filtro); else if (o?.userData.item) focar(o.userData.n); },
    passarPor(raio) { sobre = aberta && foco < 0 ? qual(raio) : null; if (aberta) renderer.domElement.style.cursor = sobre ? 'pointer' : ''; },
    // abrindo, a câmera entra no círculo; fechando, volta para onde estava. Enquanto isso, ela não obedece ao dedo: quem gira é o anel
    camera(camera, centro, dt, controles) {
      if (ajeita > 0) {
        ajeita -= dt; const k = 1 - Math.exp(-dt * 4);
        esf.setFromVector3(p1.subVectors(camera.position, centro)); esf.radius += ((aberta ? VISAO : volta) - esf.radius) * k; if (aberta) esf.phi += (1.5 - esf.phi) * k;
        camera.position.copy(centro).add(p1.setFromSpherical(esf));
      }
      if (preso !== aberta) { preso = aberta; controles.enabled = !aberta; }
    },
    // a cada quadro, antes de desenhar
    quadro(camera, dt) {
      if (!holo.visible) return;
      const p = eu().posicao;
      if (aberta && (vez += dt) > .3) { vez = 0; escrever(); }
      brilho = ate(brilho, aberta ? 1 : 0, dt * 2); tempo += dt; if (!brilho && !fichas.some(o => o.visible) && !placas.some(o => o.visible)) { holo.visible = false; limpar(); return; }
      eu().grupo.traverse(o => o.layers.enable(CAMADA)); // o boneco é desenhado de novo por cima da praça esmaecida
      veu.material.uniforms.k.value = suave(brilho);
      if (base === null) base = Math.atan2(p.x - camera.position.x, p.z - camera.position.z);
      entra *= Math.exp(-dt * 2.4); // chega girando
      if (!dedo) { if (seta && foco < 0) embalo += (seta * 1.3 - embalo) * Math.min(1, dt * 8); else embalo *= Math.exp(-dt * 2.6); giro += (embalo + (modo.passeia && cheia && !parado && !sobre && foco < 0 ? .02 : 0)) * dt; } // solto, passeia bem devagar; com o mouse numa peça, para
      const W = area.clientWidth, H = area.clientHeight;
      if (baixando < 12) { // primeiro as mais perto do meio da tela; as de trás, só quando o anel as traz
        const peso = o => { const s = o.userData; return s.n === foco && foco >= 0 ? 9 : Math.cos(s.a + desloca + giro) - Math.abs(s.y - 2.2) * .08; };
        const faltam = fichas.filter(o => o.userData.vem && !o.userData.vem.textura && !texturas.has(o.userData.vem.mini)).map(o => [peso(o), o.userData.vem]).filter(q => q[0] > -.2).sort((x, y) => y[0] - x[0]);
        for (const [, f] of faltam.slice(0, 12 - baixando)) textura(f);
      }
      for (const o of placas) {
        const s = o.userData, u = o.material.uniforms, a = base + s.a + giro + entra; s.k = ate(s.k, aberta && foco < 0 ? 1 : 0, dt * 2.5); s.luz = ate(s.luz, o === sobre ? 1 : 0, dt * 6); o.visible = s.k > 0; if (!o.visible) continue;
        const h = s.alt * (.6 + .4 * suave(s.k)) * (1 + s.luz * .12); o.position.set(p.x + Math.sin(a) * ANEL, p.y + .21 + Math.sin(tempo * .9 + s.a * 5) * .02, p.z + Math.cos(a) * ANEL);
        olha.set(p.x, o.position.y + .5, p.z); o.quaternion.setFromRotationMatrix(m4.lookAt(olha, o.position, cima)); o.scale.set(h * u.razao.value, h, 1); u.lado.value = h * u.razao.value; u.curva.value = 1 / ANEL; u.k.value = suave(s.k);
        s.cru = [...o.position.toArray(), ...o.quaternion.toArray(), h * u.razao.value, h, 1 / ANEL];
      }
      for (const o of fichas) {
        const s = o.userData, u = o.material.uniforms, escolhida = foco >= 0 && s.n === foco, a = base + s.a + desloca + giro + entra;
        if (s.espera > 0) s.espera -= dt;
        else if (s.vem !== s.item) { s.k = ate(s.k, 0, dt * 4.5); if (!s.k) { por(o); s.espera = aberta ? s.i * .015 : 0; } }
        else if (s.item && (s.item.textura || texturas.get(s.item.mini)?.userData.pronta)) s.k = ate(s.k, 1, dt * 1.7); // só aparece depois de carregada
        s.z = ate(s.z, escolhida ? 1 : 0, dt * 2.4); s.luz = ate(s.luz, o === sobre ? 1 : 0, dt * 6);
        o.visible = !!s.item && s.k > 0; if (!o.visible) continue;
        const nasce = suave(s.k), r = s.r * (.55 + .45 * nasce), f = s.item, forma = modo.globo ? 1 : f.razao, h = Math.min(s.larg / forma, s.alt) * (.5 + .5 * nasce) * (1 + s.luz * .06); let lado = h * forma, altura = h;
        p1.set(p.x + Math.sin(a) * r, p.y + 1.6 + (s.y - 1.6) * nasce + Math.sin(tempo * .9 + s.i * 2.1) * .03, p.z + Math.cos(a) * r);
        olha.set(p.x, p1.y + (p.y + 1.8 - p1.y) * .7, p.z); q1.setFromRotationMatrix(m4.lookAt(olha, p1, cima));
        s.cru = [...p1.toArray(), ...q1.toArray(), lado, altura, 1 / r];
        if (s.z > 0) { // voando até a frente da câmera, no lugar exato em que a imagem grande entra
          const z = suave(s.z), px = lugar(f.razao, W, H), D = 1.4, e = 2 * D * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / H;
          p2.set((px.x + px.w / 2 - W / 2) * e, (H / 2 - px.y - px.h / 2) * e, -D).applyQuaternion(camera.quaternion).add(camera.position); q2.copy(camera.quaternion);
          p1.lerp(p2, z); q1.slerp(q2, z); lado += (px.w * e - lado) * z; altura += (px.h * e - altura) * z;
          if (escolhida && s.z === 1 && grande.src) {
            Object.assign(grande.style, { left: `${px.x}px`, top: `${px.y}px`, width: `${px.w}px`, height: `${px.h}px` });
            if (grande.hidden) { grande.hidden = false; requestAnimationFrame(() => grande.classList.add('veio')); }
          }
        }
        o.position.copy(p1); o.quaternion.copy(q1); o.scale.set(lado, altura, 1); u.lado.value = lado; u.curva.value = (1 - suave(s.z)) / r; o.renderOrder = s.z > 0 ? 10 : 0; o.material.depthTest = !s.z;
        u.razao.value = lado / altura; u.k.value = nasce; u.claro.value = ate(u.claro.value, foco >= 0 && !escolhida && !s.z ? .3 : 1, dt * 3); u.foto.value = textura(f);
      }
    },
    // depois de desenhar a praça: o círculo por cima dela
    desenhar(camera) {
      if (holo.visible) pintar(camera);
    },
  };
}
