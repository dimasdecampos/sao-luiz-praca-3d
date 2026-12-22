// Vida na praça: pombos que levantam voo quando alguém chega perto, um vira-lata caramelo cochilando e a pipoqueira.
// Só enfeitam: cada aparelho tem os seus, nada disso passa pela rede.
import * as THREE from 'three';
import { fundir } from './leve.js';
import { brilho } from './noite.js';

// onde cada coisa fica: o ponto livre (sem canteiro, banco, poste ou árvore por perto) mais próximo do desejado
export function lugares(largo, centro, eixo, { a, c, dentro: [ix, iz] }) {
  const usados = [];
  const livre = (x, z, folga) => { for (let a = 0; a < 6.28; a += .5) if (largo.bloqueio(x + Math.cos(a) * folga, z + Math.sin(a) * folga) || largo.bloqueio(x + Math.cos(a) * folga / 2, z + Math.sin(a) * folga / 2)) return false;
    return !largo.bloqueio(x, z) && Math.hypot(x - centro.x, z - centro.z) > 7.8 + folga && largo.obstaculos.every(o => Math.hypot(o.x - x, o.z - z) > o.r + folga) && usados.every(u => Math.hypot(u.x - x, u.z - z) > u.folga + folga); };
  const achar = (ang, raio, folga) => {
    const x0 = centro.x + Math.cos(eixo + ang) * raio, z0 = centro.z + Math.sin(eixo + ang) * raio;
    for (let r = 0; r < 8; r += .4) for (let a = 0; a < 6.28; a += r ? .5 : 7) { const x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r; if (livre(x, z, folga)) { const p = { x, z, folga }; usados.push(p); return p; } }
    return null;
  };
  // a pipoqueira: na rua da Matriz, encostada na guia da praça, de frente para a igreja, à direita de quem olha para ela
  const px = a[0] + (c[0] - a[0]) * .2, pz = a[1] + (c[1] - a[1]) * .2, chao = d => largo.altura(px - ix * d, pz - iz * d);
  let guia = 1; while (guia < 8 && chao(guia) - chao(guia + .1) < .08) guia += .1; // onde a calçada desce para a rua
  const carrinho = { x: px - ix * (guia + .85), z: pz - iz * (guia + .85), folga: 1.5, giro: Math.atan2(-ix, -iz) }; usados.push(carrinho);
  const cachorro = achar(-.75, 9.6, .7);
  const pousos = [[1.9, 11], [-1.5, 12], [3, 12], [-2.4, 17], [.35, 19]].map(([a, r]) => achar(a, r, 1.1)).filter(Boolean);
  return { carrinho, cachorro, pousos };
}

const mat = cor => new THREE.MeshLambertMaterial({ color: cor });
const peca = (pai, geo, cor, x, y, z) => { const o = new THREE.Mesh(geo, typeof cor === 'string' ? mat(cor) : cor); o.position.set(x, y, z); pai.add(o); return o; };
const bola = (a, b, c) => new THREE.SphereGeometry(1, 10, 8).scale(a, b, c);

// boneco: função que cria um (passeio.js); gente(): posições de quem está na praça; noite(): 0 a 1
export function bichos(cena, largo, centro, { carrinho, cachorro, pousos }, { boneco, chao, gente, noite }) {
  const quadros = [];

  if (carrinho) {
    const g = new THREE.Group(), { x, z } = carrinho; g.position.set(x, chao(x, z), z); g.rotation.y = carrinho.giro;
    const VERM = '#c8262c', CREME = '#f6efdc', FERRO = '#2b2b2e', caixa = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    peca(g, caixa(1.15, .5, .65), VERM, 0, .72, 0); peca(g, caixa(1.21, .05, .71), CREME, 0, .98, 0); peca(g, caixa(1.21, .05, .71), CREME, 0, .47, 0);
    for (const a of [-1, 1]) { for (const b of [-1, 1]) peca(g, caixa(.035, .95, .035), FERRO, a * .54, 1.45, b * .29); peca(g, new THREE.TorusGeometry(.3, .03, 6, 18).rotateY(Math.PI / 2), FERRO, a * .63, .33, .08);
      for (let k = 0; k < 4; k++) peca(g, caixa(.02, .58, .022).rotateX(k * Math.PI / 4), FERRO, a * .63, .33, .08); }
    peca(g, caixa(.04, .44, .04), FERRO, 0, .22, -.24); // pé de apoio
    for (let k = 0; k < 8; k++) peca(g, caixa(.175, .05, .95), k % 2 ? CREME : VERM, -.6125 + k * .175, 1.96, 0), peca(g, caixa(.175, .14, .02), k % 2 ? CREME : VERM, -.6125 + k * .175, 1.87, .47); // toldo listrado
    const c = document.createElement('canvas'); c.width = 256; c.height = 80; const t = c.getContext('2d'); t.fillStyle = CREME; t.fillRect(0, 0, 256, 80); t.fillStyle = VERM; t.font = '800 58px Georgia, serif'; t.textAlign = 'center'; t.textBaseline = 'middle'; t.fillText('PIPOCA', 128, 43);
    const letreiro = new THREE.CanvasTexture(c); letreiro.colorSpace = THREE.SRGBColorSpace; peca(g, new THREE.PlaneGeometry(.95, .3), new THREE.MeshLambertMaterial({ map: letreiro }), 0, .72, .328);
    for (let k = 0; k < 6; k++) peca(g, new THREE.CylinderGeometry(.05, .035, .13, 8), k % 2 ? VERM : CREME, -.42 + k * .1, 1.07, .28); // saquinhos
    fundir(g);
    const milho = brilho(new THREE.MeshLambertMaterial({ color: '#fbf0c8', emissive: '#ffd98a' }), .12, .75); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const monte = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.045, 0), milho, 150), m4 = new THREE.Matrix4();
    for (let k = 0; k < 150; k++) { const px = (r() - .5) * .9, pz = (r() - .62) * .42; m4.makeRotationY(r() * 6).setPosition(px, 1.03 + r() * .3 * (1 - Math.abs(px) * 1.3), pz); monte.setMatrixAt(k, m4); }
    g.add(monte); g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); cena.add(g);
    // a pipoqueira, atrás do carrinho
    const v = boneco(cena, chao, { nome: '', sexo: 1, pele: 3, cabelo: 0, estilo: 1, camisa: '#ffffff', calca: '#3b3b3b', chapeu: 1, tema: 0 });
    const a = g.rotation.y; v.colocar(x - Math.sin(a) * .85, z - Math.cos(a) * .85); v.olhar(a); v.grupo.rotation.y = a;
    let espera = 4;
    quadros.push(dt => { v.andar(dt); if ((espera -= dt) < 0) { espera = 12; if (gente().some(p => Math.hypot(p.x - x, p.z - z) < 7)) v.gesto(0); } }); // acena para quem passa
  }

  if (cachorro) {
    const g = new THREE.Group(), { x, z } = cachorro, CARAMELO = '#c58d4e', CLARO = '#e2bd86', ESCURO = '#2a1d15'; g.position.set(x, chao(x, z), z); g.rotation.y = 1.1; g.scale.setScalar(1.12);
    const corpo = new THREE.Group(), cabeca = new THREE.Group(), rabo = new THREE.Group(); g.add(corpo, cabeca, rabo);
    peca(corpo, bola(.14, .125, .29), CARAMELO, 0, .125, 0); peca(corpo, bola(.1, .07, .2), CLARO, .05, .075, .03); peca(corpo, bola(.12, .12, .13), CARAMELO, .03, .12, -.2);
    for (const [px, pz, giro] of [[.13, .2, .35], [.03, .27, -.1], [.17, -.17, .9], [.15, -.27, 1.2]]) { peca(corpo, new THREE.CapsuleGeometry(.032, .17, 3, 7).rotateX(Math.PI / 2).rotateY(giro), CARAMELO, px, .035, pz); }
    cabeca.position.set(0, .13, .27);
    peca(cabeca, bola(.085, .08, .1), CARAMELO, 0, .0, .07); peca(cabeca, bola(.045, .04, .075), CLARO, 0, -.02, .17); peca(cabeca, bola(.018, .015, .015), ESCURO, 0, .0, .242);
    for (const l of [-1, 1]) { peca(cabeca, bola(.028, .065, .045), '#8f5f30', l * .075, .03, .045).rotation.z = l * .5; peca(cabeca, bola(.011, .011, .008), ESCURO, l * .042, .025, .152); }
    rabo.position.set(.02, .1, -.3); peca(rabo, new THREE.CapsuleGeometry(.02, .2, 3, 6).rotateX(-1.2), CARAMELO, 0, .02, -.1);
    for (const o of [corpo, cabeca, rabo]) fundir(o, true); g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); cena.add(g);
    let t = 0, acordado = 0;
    quadros.push(dt => { // dorme; com alguém perto, levanta a cabeça e abana o rabo
      t += dt; const perto = gente().some(p => Math.hypot(p.x - x, p.z - z) < 3.2); acordado += ((perto ? 1 : 0) - acordado) * Math.min(1, dt * 3);
      corpo.scale.y = 1 + Math.sin(t * 1.7) * .025; cabeca.position.y = .1 + acordado * .15; cabeca.rotation.x = .12 - acordado * .3; cabeca.rotation.y = (1 - acordado) * .5; rabo.rotation.y = Math.sin(t * 13) * .55 * acordado;
    });
  }

  if (pousos.length > 1) {
    // pombo de 30 cm, olhando para +z; as asas abertas só aparecem voando
    const modelo = new THREE.Group();
    peca(modelo, bola(.062, .06, .12).rotateX(-.25), '#8d95a3', 0, .115, 0); peca(modelo, bola(.055, .045, .1).rotateX(-.2), '#a9b0bb', 0, .135, -.02); peca(modelo, bola(.036, .06, .036).rotateX(.25), '#4f7a72', 0, .18, .085);
    peca(modelo, bola(.03, .029, .034), '#5d6573', 0, .235, .1); peca(modelo, new THREE.ConeGeometry(.009, .03, 5).rotateX(Math.PI / 2), '#3a3430', 0, .23, .145); peca(modelo, new THREE.BoxGeometry(.06, .012, .11), '#5d6573', 0, .1, -.15);
    for (const l of [-1, 1]) peca(modelo, new THREE.CylinderGeometry(.006, .006, .07, 4), '#c4574b', l * .022, .035, .01);
    const corpoGeo = fundir(modelo).children[0], N = 14;
    const asaGeo = new THREE.BufferGeometry(); asaGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .06, 0, 0, -.07, .15, 0, .05, .15, 0, .05, 0, 0, -.07, .15, 0, -.07, .15, 0, .05, .15, 0, -.07, .29, 0, -.05], 3)); asaGeo.computeVertexNormals();
    const corpos = new THREE.InstancedMesh(corpoGeo.geometry, corpoGeo.material, N), asas = new THREE.InstancedMesh(asaGeo, new THREE.MeshLambertMaterial({ color: '#b4bac4', side: THREE.DoubleSide }), N * 2);
    corpos.frustumCulled = asas.frustumCulled = false; corpos.receiveShadow = true; cena.add(corpos, asas);
    const r = Math.random, em = p => { const a = r() * 6.28, d = Math.sqrt(r()) * 1.5; return [p.x + Math.cos(a) * d, p.z + Math.sin(a) * d]; };
    const bandos = [0, 1].map(b => ({ pouso: b })), aves = Array.from({ length: N }, (_, i) => { const bando = bandos[i % 2], [x, z] = em(pousos[bando.pouso]); return { bando, x, z, y: chao(x, z), giro: r() * 6.28, bica: r() * 5, anda: 0, voo: null }; });
    const o = new THREE.Object3D(), asa = new THREE.Object3D(); o.rotation.order = 'YXZ'; let t = 0;
    quadros.push(dt => {
      const visivel = noite() < .6; corpos.visible = asas.visible = visivel; if (!visivel) return; // de noite dormem
      t += dt; const pessoas = gente();
      for (const b of bandos) {
        if (aves.some(a => a.bando === b && (a.voo || false))) continue;
        if (!aves.some(a => a.bando === b && pessoas.some(p => Math.hypot(p.x - a.x, p.z - a.z) < 2.3 && Math.abs(p.y - a.y) < 1.5))) continue;
        // assustou: o bando vai para o pouso livre mais longe das pessoas
        const longe = i => Math.min(99, ...pessoas.map(p => Math.hypot(p.x - pousos[i].x, p.z - pousos[i].z))), opcoes = pousos.map((_, i) => i).filter(i => bandos.every(c => c.pouso !== i));
        if (!opcoes.length) continue;
        b.pouso = opcoes.sort((i, j) => longe(j) - longe(i))[0];
        for (const a of aves) if (a.bando === b) { const [x, z] = em(pousos[b.pouso]); a.voo = { de: [a.x, a.y, a.z], para: [x, chao(x, z), z], t: -r() * .35, dura: 2.2 + r() * .9 + Math.hypot(x - a.x, z - a.z) * .06, alto: 5.5 + r() * 2.5 }; }
      }
      aves.forEach((a, i) => {
        let bate = 0, inclina = 0;
        if (a.voo) {
          const v = a.voo; v.t += dt; const k = Math.min(1, Math.max(0, v.t / v.dura)), e = k * k * (3 - 2 * k);
          a.x = v.de[0] + (v.para[0] - v.de[0]) * e; a.z = v.de[2] + (v.para[2] - v.de[2]) * e; a.y = v.de[1] + (v.para[1] - v.de[1]) * e + v.alto * Math.sin(Math.PI * k ** .75);
          if (k > 0) { a.giro = Math.atan2(v.para[0] - v.de[0], v.para[2] - v.de[2]); bate = Math.sin(t * (k > .8 ? 22 : 30) + i) * .95; inclina = -.35 * Math.cos(Math.PI * k); } if (k >= 1) a.voo = null;
        } else if (a.anda > 0) { // uns passinhos, sem sair de perto do pouso
          a.anda -= dt; const nx = a.x + Math.sin(a.giro) * .35 * dt, nz = a.z + Math.cos(a.giro) * .35 * dt, p = pousos[a.bando.pouso];
          if (Math.hypot(nx - p.x, nz - p.z) < 1.8) { a.x = nx; a.z = nz; a.y = chao(nx, nz); } else a.giro += 2.6; inclina = Math.sin(t * 16 + i) * .06;
        } else { a.bica -= dt; if (a.bica < 0) { a.bica = 1 + r() * 4; if (r() < .6) { a.anda = .6 + r() * 1.4; a.giro += (r() - .5) * 2.4; } } else if (a.bica < .7) inclina = Math.sin((.7 - a.bica) / .7 * Math.PI * 2) ** 2 * .85; } // bicando o chão
        o.position.set(a.x, a.y, a.z); o.rotation.set(inclina, a.giro, 0); o.scale.setScalar(1.15); o.updateMatrix(); corpos.setMatrixAt(i, o.matrix);
        for (const l of [0, 1]) { asa.position.set(0, .15, .02); asa.rotation.set(0, l ? Math.PI : 0, bate); asa.scale.set(1, 1, 1).multiplyScalar(bate ? 1 : 0.0001); if (l) asa.rotation.set(Math.PI, 0, 0), asa.rotation.set(0, Math.PI, bate); asa.updateMatrix(); asa.matrix.premultiply(o.matrix); asas.setMatrixAt(i * 2 + l, asa.matrix); }
      });
      corpos.instanceMatrix.needsUpdate = asas.instanceMatrix.needsUpdate = true;
    });
  }
  return { quadro(dt) { for (const f of quadros) f(dt); } };
}
