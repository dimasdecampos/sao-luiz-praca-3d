// As rampas do carrinho, de tábua pintada: três na praça, três na rua, uma que sobe a escada do coreto e outra no piso dele, para saltar por cima da grade. Só aparecem para quem está dirigindo, e em lugar com pista livre para tomar embalo e para cair.
import * as THREE from 'three';
import { fundir } from './leve.js';

const COMP = 2.1, LARGO = 1.5, ALTO = .6, CURVA = 1.25, CADA = 3; // a rampa começa suave e empina
const PADRAO = { comp: COMP, largo: LARGO, alto: ALTO, curva: CURVA }, perfil = (q, k) => q.alto * k ** q.curva;

// livre(x, z): dá para passar; altura: o chão; naPraca(x, z): praça ou rua; evitar: [{ x, z, r }]
export function rampas({ limites, livre, altura, naPraca, coreto, evitar, ruas = [], pronta = () => true }) {
  let lista = null, cena = null, surge = 0, ligadas = false, soRuas = false; const pinturas = new Map(), deRua = ruas.map(q => ({ ...q, s: Math.sin(q.giro), c: Math.cos(q.giro), rua: true })); /* ruas: as das outras ruas, em lugar certo; valem também na corrida */ const xs = limites.map(p => p[0]), zs = limites.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  function pista(x, z, g, antes, depois) {
    const s = Math.sin(g), c = Math.cos(g), h0 = altura(x, z); let ant = null;
    for (let d = -antes; d <= depois; d += .5) { for (const l of [0, -.8, .8]) if (!livre(x + s * d + c * l, z + c * d - s * l)) return false; const h = altura(x + s * d, z + c * d); if (!Number.isFinite(h) || Math.abs(h - h0) > (Math.abs(d) < 1.6 ? .07 : .5) || (ant !== null && Math.abs(h - ant) > .17)) return false; ant = h; }
    return true;
  }
  // a chegada da rampa do coreto e o lugar onde se cai do salto ficam livres
  const noCaminho = (e, x, z) => { const dx = x - e.x, dz = z - e.z, d = (dx * e.s + dz * e.c) * (e.curva === 1 ? -1 : 1); return d > 0 && d < 18 && Math.abs(dx * e.c - dz * e.s) < 3; };
  function escolher() { // sempre as mesmas, porque o sorteio parte do mesmo número
    let s = 71; const r = () => (s = s * 16807 % 2147483647) / 2147483647, doPalco = doCoreto(), achadas = [], quantas = q => achadas.filter(a => a.praca === q).length;
    for (const [antes, depois, vao, vezes] of [[5, 8, 9, 1500], [3.5, 6.5, 6, 1500]]) for (let n = 0; n < vezes && achadas.length < CADA * 2; n++) {
      const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), giro = Math.floor(r() * 12) * Math.PI / 6; if (!livre(x, z)) continue;
      const praca = !!naPraca(x, z); if (quantas(praca) >= CADA || evitar.some(e => Math.hypot(e.x - x, e.z - z) < e.r) || doPalco.some(e => noCaminho(e, x, z)) || achadas.some(a => Math.hypot(a.x - x, a.z - z) < vao)) continue;
      if (pista(x, z, giro, antes, depois)) achadas.push({ x, z, giro, praca, s: Math.sin(giro), c: Math.cos(giro), y: altura(x, z), ...PADRAO });
    }
    return [...achadas, ...doPalco];
  }
  function doCoreto() {
    const { x, z } = coreto, em = (a, d) => [x + Math.sin(a) * d, z + Math.cos(a) * d], piso = altura(x, z), lados = Array.from({ length: 8 }, (_, i) => Math.PI / 8 + i * Math.PI / 4); if (!(piso > 0)) return [];
    // a entrada é o lado em que a escada sai mais longe; o salto, o que tem mais caminho livre lá fora, de preferência em frente
    const degraus = a => { let n = 0; for (let d = 5.6; d < 9; d += .2) { const h = altura(...em(a, d)); if (Number.isFinite(h) && h > altura(...em(a, 12)) + .2) n++; } return n; }, entra = lados.reduce((m, a) => (degraus(a) > degraus(m) ? a : m)), chao = altura(...em(entra, 12.4));
    const feita = (a, d, giro, y, mais) => { const [px, pz] = em(a, d); return { x: px, z: pz, giro, y, praca: true, coreto: true, s: Math.sin(giro), c: Math.cos(giro), ...mais }; };
    const solta = a => { let d = 6.6; while (d < 19 && [0, -.6, .6].every(l => livre(em(a, d)[0] + Math.cos(a) * l, em(a, d)[1] - Math.sin(a) * l))) d += .4; return d - Math.abs(Math.sin((a - entra - Math.PI) / 2)) * 3; }, sai = lados.filter(a => Math.cos(a - entra) < .1).reduce((m, a) => (solta(a) > solta(m) ? a : m));
    return [feita(entra, 8.95, entra + Math.PI, chao, { comp: 6.7, largo: 1.7, alto: piso - chao + .01, curva: 1 }), feita(sai, 3.75, sai, piso, { comp: 2.7, largo: 1.6, alto: 1.3, curva: 1.25, salta: true }) /* a grade fica a 5,2 m do meio e tem 1,14 m: a tábua chega até ela, e mais alta */];
  }
  function desenhar(q) {
    const { comp: COMP, largo: LARGO } = q, setas = Math.max(1, Math.round(COMP / 2.1));
    const g = new THREE.Group(), n = 8, forma = new THREE.Shape(); forma.moveTo(0, 0); for (let i = 1; i <= n; i++) forma.lineTo(i / n * COMP, perfil(q, i / n)); forma.lineTo(COMP, 0); forma.closePath();
    const lado = new THREE.ExtrudeGeometry(forma, { depth: LARGO - .06, bevelEnabled: false }).rotateY(-Math.PI / 2).translate((LARGO - .06) / 2, 0, -COMP / 2); g.add(new THREE.Mesh(lado, new THREE.MeshLambertMaterial({ color: '#8a5a33' })));
    const chave = setas; let tinta = pinturas.get(chave); if (!tinta) { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const t = c.getContext('2d'); for (let i = 0; i < 8; i++) { t.fillStyle = i % 2 ? '#c98f52' : '#bd8247'; t.fillRect(0, i * 32, 128, 32); t.fillStyle = 'rgba(70,40,15,.5)'; t.fillRect(0, i * 32, 128, 2); }
    t.strokeStyle = '#ffcf33'; t.lineWidth = 15; t.lineJoin = 'miter'; for (const y of [66, 126, 186]) { t.beginPath(); t.moveTo(26, y + 30); t.lineTo(64, y); t.lineTo(102, y + 30); t.stroke(); } t.fillStyle = '#1f6fb5'; t.fillRect(0, 0, 7, 256); t.fillRect(121, 0, 7, 256); t.fillStyle = '#d2342c'; if (setas === 1) t.fillRect(0, 0, 128, 12); // as setas apontam para onde se salta
    const mapa = new THREE.CanvasTexture(c); mapa.colorSpace = THREE.SRGBColorSpace; mapa.anisotropy = 4; mapa.wrapT = THREE.RepeatWrapping; pinturas.set(chave, tinta = new THREE.MeshLambertMaterial({ map: mapa, side: THREE.DoubleSide })); }
    const piso = new THREE.PlaneGeometry(LARGO, COMP, 1, n).rotateX(-Math.PI / 2), p = piso.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, perfil(q, Math.max(0, p.getZ(i) / COMP + .5)) + .012); // o alto da figura fica do lado do salto
    const uv = piso.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, (p.getZ(i) / COMP + .5) * setas); piso.computeVertexNormals(); g.add(new THREE.Mesh(piso, tinta));
    fundir(g); g.position.set(q.x, q.y, q.z); g.rotation.y = q.giro; if (q.rua) { const h = d => altura(q.x + q.s * d, q.z + q.c * d), sobe = Math.atan2(h(COMP / 2) - h(-COMP / 2), COMP); g.rotation.order = 'YXZ'; if (Number.isFinite(sobe)) g.rotation.x = -sobe; } /* na ladeira, deita com ela */ g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.visible = false; cena.add(g); return g;
  }
  // em qual rampa está (x, z), e quanto dela já subiu
  const em = (x, z) => { if (!ligadas) return null; for (const q of lista) { if (!q.g?.visible) continue; const dx = x - q.x, dz = z - q.z, k = (dx * q.s + dz * q.c) / q.comp + .5; if (k >= 0 && k <= 1 && Math.abs(dx * q.c - dz * q.s) <= q.largo / 2) return { q, k }; } return null; };
  return {
    get lista() { return lista; }, em,
    montar(c) { cena = c; },
    // corrida: só as das ruas, que fazem parte da pista, todas viradas para onde se corre. sentido(x, z): o rumo da prova ali, ou null fora do percurso
    mostrar(sim, corrida = false, sentido = null) { for (const q of deRua) { q.giro0 ??= q.giro; const r = corrida && sentido ? sentido(q.x, q.z) : null, giro = r !== null && Math.cos(r - q.giro0) < 0 ? q.giro0 + Math.PI : q.giro0; if (giro !== q.giro) { q.giro = giro; q.s = Math.sin(giro); q.c = Math.cos(giro); if (q.g) { q.g.rotation.y = giro; q.g.rotation.x *= -1; } } }
      if (sim && !lista) { lista = [...escolher(), ...deRua]; for (const q of lista) if (!q.rua) q.g = desenhar(q); } ligadas = sim; soRuas = corrida; surge = sim && !corrida ? 0 : 1; if (lista) for (const q of lista) { const ve = sim && (q.rua ? pronta(q.dono) : !corrida); if (ve && !q.g) { q.y = altura(q.x, q.z); if (Number.isFinite(q.y)) q.g = desenhar(q); } if (q.g) { q.g.visible = ve; q.g.scale.y = 1; } } },
    quadro(dt) { if (ligadas && surge < 1) { surge = Math.min(1, surge + dt * 2.5); for (const q of lista) q.g?.scale.set(1, Math.max(.02, surge), 1); } },
    altura(x, z) { const r = em(x, z); const h = altura(x, z); if (!r) return h; return r.q.coreto ? Math.max(Number.isFinite(h) ? h : -1e9, r.q.y + perfil(r.q, r.k)) : h + perfil(r.q, r.k); },
    // quanto se sobe por metro, indo para rumo
    ladeira(x, z, rumo) { const r = em(x, z); return r ? r.q.alto * r.q.curva * r.k ** (r.q.curva - 1) / r.q.comp * Math.cos(rumo - r.q.giro) : 0; },
  };
}
