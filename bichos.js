// Vida na praça: pombos que levantam voo quando alguém chega perto, os vira-latas (caes.js) e a pipoqueira.
// Só enfeitam: cada aparelho tem os seus, nada disso passa pela rede.
import * as THREE from 'three';
import { fundir } from './leve.js';
import { brilho } from './noite.js';
import { caes } from './caes.js';
import { bonecoes } from './bonecoes.js';

// onde cada coisa fica: o ponto livre (sem canteiro, banco, poste ou árvore por perto) mais próximo do desejado
export function lugares(largo, centro, eixo, { a, c, dentro: [ix, iz] }) {
  const usados = [];
  const livre = (x, z, folga) => { for (let a = 0; a < 6.28; a += .5) if (largo.bloqueio(x + Math.cos(a) * folga, z + Math.sin(a) * folga) || largo.bloqueio(x + Math.cos(a) * folga / 2, z + Math.sin(a) * folga / 2)) return false;
    return !largo.bloqueio(x, z) && Math.hypot(x - centro.x, z - centro.z) > 7.8 + folga && largo.obstaculos.every(o => Math.hypot(o.x - x, o.z - z) > o.r + folga) && usados.every(u => Math.hypot(u.x - x, u.z - z) > u.folga + folga); };
  const achar = (ang, raio, folga) => perto(centro.x + Math.cos(eixo + ang) * raio, centro.z + Math.sin(eixo + ang) * raio, folga);
  const perto = (x0, z0, folga) => {
    for (let r = 0; r < 8; r += .4) for (let a = 0; a < 6.28; a += r ? .5 : 7) { const x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r; if (livre(x, z, folga)) { const p = { x, z, folga }; usados.push(p); return p; } }
    return null;
  };
  // a pipoqueira: na rua da Matriz, encostada na guia da praça, de frente para a igreja, à direita de quem olha para ela
  const px = a[0] + (c[0] - a[0]) * .2, pz = a[1] + (c[1] - a[1]) * .2, chao = d => largo.altura(px - ix * d, pz - iz * d);
  let guia = 1; while (guia < 8 && chao(guia) - chao(guia + .1) < .08) guia += .1; // onde a calçada desce para a rua
  const carrinho = { x: px - ix * (guia + .85), z: pz - iz * (guia + .85), folga: 1.5, giro: Math.atan2(-ix, -iz) }; usados.push(carrinho);
  const cachorro = achar(-.75, 9.6, .7);
  const pousos = [[1.9, 11], [-1.5, 12], [3, 12], [-2.4, 17], [.35, 19]].map(([a, r]) => achar(a, r, 1.1)).filter(Boolean);
  const aviao = perto(-26, 16, 1.8), carro = perto(-9.5, -22, 1.3), saci = achar(-2.2, 14, .9); // os brinquedos (brinquedos.js)
  return { carrinho, cachorro, pousos, aviao, carro, saci };
}

const mat = cor => new THREE.MeshLambertMaterial({ color: cor });
const peca = (pai, geo, cor, x, y, z) => { const o = new THREE.Mesh(geo, typeof cor === 'string' ? mat(cor) : cor); o.position.set(x, y, z); pai.add(o); return o; };
const bola = (a, b, c) => new THREE.SphereGeometry(1, 10, 8).scale(a, b, c);

// boneco: função que cria um (passeio.js); gente(): posições de quem está na praça; noite(): 0 a 1
export function bichos(cena, largo, centro, { carrinho, cachorro, pousos }, { boneco, chao, gente, noite, tapa, filme }) {
  const quadros = []; let comida = null, naFita = false; // no vídeo, os cachorros e os bonecões refazem o que foi filmado (video.js)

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
    quadros.push(dt => { v.andar(dt); if (!v.movendo && !v.voando) v.olhar(a); if ((espera -= dt) < 0) { espera = 12; if (gente().some(p => Math.hypot(p.x - x, p.z - z) < 7)) v.gesto(0); } }); // acena para quem passa
  }

  const latas = caes(cena, largo, centro, cachorro, { chao, gente }); quadros.push(dt => { if (!naFita) latas.quadro(dt); }); // os cachorros (caes.js)
  let hora = 5; // no filme, o relógio é o da gravação
  const gigantes = bonecoes(cena, centro, { chao, naPraca: largo.naPraca, gente, tapa, ...(filme && { relogio: () => hora }) }); quadros.push(dt => { hora += dt; if (!naFita) gigantes.quadro(dt); }); // João Paulino e Maria Angu (bonecoes.js)

  if (pousos.length > 1) {
    // pombo de 30 cm, olhando para +z; as asas abertas só aparecem voando
    const modelo = new THREE.Group();
    peca(modelo, bola(.062, .06, .12).rotateX(-.25), '#8d95a3', 0, .115, 0); peca(modelo, bola(.055, .045, .1).rotateX(-.2), '#a9b0bb', 0, .135, -.02); peca(modelo, bola(.036, .06, .036).rotateX(.25), '#4f7a72', 0, .18, .085);
    peca(modelo, bola(.03, .029, .034), '#5d6573', 0, .235, .1); peca(modelo, new THREE.ConeGeometry(.009, .03, 5).rotateX(Math.PI / 2), '#3a3430', 0, .23, .145); peca(modelo, new THREE.BoxGeometry(.06, .012, .11), '#5d6573', 0, .1, -.15);
    for (const o of modelo.children) o.position.y += .015; // o corpo acima das pernas
    for (const l of [-1, 1]) { peca(modelo, new THREE.CylinderGeometry(.007, .007, .09, 5), '#c4574b', l * .024, .045, .01); for (const a of [-.5, 0, .5, Math.PI]) peca(modelo, new THREE.BoxGeometry(.009, .008, .04).translate(0, 0, .02).rotateY(a), '#c4574b', l * .024, .005, .01); } // pernas e dedos
    const corpoGeo = fundir(modelo).children[0], N = 14;
    const asaGeo = new THREE.BufferGeometry(); asaGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .06, 0, 0, -.07, .15, 0, .05, .15, 0, .05, 0, 0, -.07, .15, 0, -.07, .15, 0, .05, .15, 0, -.07, .29, 0, -.05], 3)); asaGeo.computeVertexNormals();
    const corpos = new THREE.InstancedMesh(corpoGeo.geometry, corpoGeo.material, N), asas = new THREE.InstancedMesh(asaGeo, new THREE.MeshLambertMaterial({ color: '#b4bac4', side: THREE.DoubleSide }), N * 2);
    corpos.frustumCulled = asas.frustumCulled = false; corpos.receiveShadow = true; cena.add(corpos, asas);
    // só no calçamento: a mureta e a terra dos canteiros são mais altas que o piso, e ali o pombo ficava enterrado até a barriga
    const r = Math.random, pisa = (x, z) => { if (largo.bloqueio(x, z)) return false; for (let a = 0; a < 6.28; a += .785) if (largo.bloqueio(x + Math.cos(a) * .3, z + Math.sin(a) * .3)) return false; return true; };
    const em = p => { for (let n = 0; n < 20; n++) { const a = r() * 6.28, d = Math.sqrt(r()) * 1.5, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (pisa(x, z)) return [x, z]; } return [p.x, p.z]; };
    const bandos = [0, 1].map(b => ({ pouso: b })), aves = Array.from({ length: N }, (_, i) => { const bando = bandos[i % 2], [x, z] = em(pousos[bando.pouso]); return { bando, x, z, y: chao(x, z), giro: r() * 6.28, bica: r() * 5, anda: 0, voo: null, grao: null, come: 0, so: 0 }; });
    // a pipoca do jogo (pipoca.js): cada grão cai no calçamento, um pombo o escolhe e vai até ele, andando ou num voo curto
    const MAX = 90, graos = [], milhos = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.032, 0), mat('#fbf0c8'), MAX); milhos.frustumCulled = false; milhos.count = 0; cena.add(milhos);
    comida = {
      ativa: false, medo: 2.3, comeu: 0, dormem: () => noite() >= .6, sobra: () => graos.length > 0,
      limpar() { graos.length = 0; for (const a of aves) { a.grao = null; a.come = 0; } },
      jogar(p, giro) { // um punhado, uns dois metros à frente
        let n = 0;
        for (let k = 0; k < 6 && graos.length < MAX; k++) for (let v = 0; v < 8; v++) {
          const a = giro + (r() - .5) * 1.1, d = 1.7 + r() * 1.5, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d, y = chao(x, z);
          if (!pisa(x, z) || Math.abs(y - p.y) > .6) continue;
          graos.push({ x, z, y: y + .03, de: [p.x, p.y + 1.15, p.z], t: -k * .03, dono: null }); n++; break;
        }
        return n;
      },
    };
    const voar = (a, x, z, dura, alto, t = 0) => { a.voo = { de: [a.x, a.y, a.z], para: [x, chao(x, z), z], t, dura, alto }; if (a.grao) a.grao.dono = null; a.grao = null; a.come = 0; };
    const atrasDoGrao = (a, dt) => { // devolve a inclinação do corpo, ou null se não há pipoca para ele
      if (a.grao && !graos.includes(a.grao)) a.grao = null;
      if (!a.grao) { let menor = 45; for (const g of graos) { const d = Math.hypot(g.x - a.x, g.z - a.z); if (g.t >= .55 && !g.dono && d < menor) { menor = d; a.grao = g; } } if (a.grao) a.grao.dono = a; }
      const g = a.grao; if (!g) return null; a.so = 0; a.anda = 0;
      const dx = g.x - a.x, dz = g.z - a.z, d = Math.hypot(dx, dz); if (d > .01) a.giro = Math.atan2(dx, dz);
      if (d < .2) { a.come += dt; if (a.come > .45) { graos.splice(graos.indexOf(g), 1); a.grao = null; a.come = 0; comida.comeu++; } return Math.sin(Math.min(1, a.come / .45) * Math.PI) * .85; }
      const passo = Math.min(1.15 * dt, d - .17), nx = a.x + dx / d * passo, nz = a.z + dz / d * passo;
      if (d > 4 || !pisa(nx, nz)) { const [x, z] = d > 4 ? em(g) : [g.x, g.z]; voar(a, x, z, .8 + d * .13, .5 + d * .14, -r() * .4); return 0; } // longe, ou com um canteiro no caminho
      a.x = nx; a.z = nz; a.y = chao(nx, nz); return Math.sin(t * 18) * .06;
    };
    const o = new THREE.Object3D(), asa = new THREE.Object3D(); o.rotation.order = 'YXZ'; let t = 0;
    quadros.push(dt => {
      const visivel = noite() < .6; corpos.visible = asas.visible = milhos.visible = visivel; if (!visivel) return; // de noite dormem
      t += dt; const pessoas = [...gente(), latas.solto, ...gigantes.onde]; // o cachorro que passeia e os bonecões também espantam os pombos
      for (const b of bandos) {
        if (aves.some(a => a.bando === b && (a.voo || false))) continue;
        if (!aves.some(a => a.bando === b && pessoas.some((p, i) => Math.hypot(p.x - a.x, p.z - a.z) < (comida.ativa && !i ? comida.medo : 2.3) && Math.abs(p.y - a.y) < 1.5))) continue;
        // assustou: o bando vai para o pouso livre mais longe das pessoas
        const longe = i => Math.min(99, ...pessoas.map(p => Math.hypot(p.x - pousos[i].x, p.z - pousos[i].z))), opcoes = pousos.map((_, i) => i).filter(i => bandos.every(c => c.pouso !== i));
        if (!opcoes.length) continue;
        b.pouso = opcoes.sort((i, j) => longe(j) - longe(i))[0];
        for (const a of aves) if (a.bando === b) { const [x, z] = em(pousos[b.pouso]); voar(a, x, z, 2.2 + r() * .9 + Math.hypot(x - a.x, z - a.z) * .06, 5.5 + r() * 2.5, -r() * .35); }
      }
      aves.forEach((a, i) => {
        let bate = 0, inclina = 0, bico = null;
        if (a.voo) {
          const v = a.voo; v.t += dt; const k = Math.min(1, Math.max(0, v.t / v.dura)), e = k * k * (3 - 2 * k);
          a.x = v.de[0] + (v.para[0] - v.de[0]) * e; a.z = v.de[2] + (v.para[2] - v.de[2]) * e; a.y = v.de[1] + (v.para[1] - v.de[1]) * e + v.alto * Math.sin(Math.PI * k ** .75);
          if (k > 0) { a.giro = Math.atan2(v.para[0] - v.de[0], v.para[2] - v.de[2]); bate = Math.sin(t * (k > .8 ? 22 : 30) + i) * .95; inclina = -.35 * Math.cos(Math.PI * k); } if (k >= 1) a.voo = null;
        } else if (graos.length && (bico = atrasDoGrao(a, dt)) !== null) inclina = bico;
        else if (Math.hypot(a.x - pousos[a.bando.pouso].x, a.z - pousos[a.bando.pouso].z) > 2.4 && (a.so += dt) > 4) { const [x, z] = em(pousos[a.bando.pouso]); a.so = 0; voar(a, x, z, 1.8 + r(), 2.5 + r(), -r() * .5); } // acabou a pipoca: volta ao pouso
        else if (a.anda > 0) { // uns passinhos, sem sair de perto do pouso
          a.anda -= dt; const nx = a.x + Math.sin(a.giro) * .35 * dt, nz = a.z + Math.cos(a.giro) * .35 * dt, p = pousos[a.bando.pouso];
          if (Math.hypot(nx - p.x, nz - p.z) < 1.8 && pisa(nx, nz)) { a.x = nx; a.z = nz; a.y = chao(nx, nz); } else a.giro += 2.6; inclina = Math.sin(t * 16 + i) * .06;
        } else { a.bica -= dt; if (a.bica < 0) { a.bica = 1 + r() * 4; if (r() < .6) { a.anda = .6 + r() * 1.4; a.giro += (r() - .5) * 2.4; } } else if (a.bica < .7) inclina = Math.sin((.7 - a.bica) / .7 * Math.PI * 2) ** 2 * .85; } // bicando o chão
        o.position.set(a.x, a.y, a.z); o.rotation.set(inclina, a.giro, 0); o.scale.setScalar(1.15); o.updateMatrix(); corpos.setMatrixAt(i, o.matrix);
        for (const l of [0, 1]) { asa.position.set(0, .165, .02); asa.rotation.set(0, l ? Math.PI : 0, bate); asa.scale.set(1, 1, 1).multiplyScalar(bate ? 1 : 0.0001); if (l) asa.rotation.set(Math.PI, 0, 0), asa.rotation.set(0, Math.PI, bate); asa.updateMatrix(); asa.matrix.premultiply(o.matrix); asas.setMatrixAt(i * 2 + l, asa.matrix); }
      });
      graos.forEach((g, i) => { g.t += dt; const k = Math.min(1, Math.max(0, g.t / .55)); o.position.set(g.de[0] + (g.x - g.de[0]) * k, g.de[1] + (g.y - g.de[1]) * k + Math.sin(Math.PI * k) * .45, g.de[2] + (g.z - g.de[2]) * k); o.rotation.set(g.x * 9, g.z * 9, 0); o.scale.setScalar(1); o.updateMatrix(); milhos.setMatrixAt(i, o.matrix); });
      milhos.count = graos.length; milhos.instanceMatrix.needsUpdate = true;
      corpos.instanceMatrix.needsUpdate = asas.instanceMatrix.needsUpdate = true;
    });
  }
  return { outros: [...latas.outros, ...gigantes.outros], pipoca: comida, quadro(dt, fita = false) { naFita = fita; for (const f of quadros) f(dt); } };
}
