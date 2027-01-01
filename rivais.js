// Os adversários de quem corre sozinho (corrida.js): três pilotos do jogo, um em cada tipo de carro. Seguem a linha da pista (corrida-linha.js), freiam nas curvas,
// trocam de faixa para passar, gastam turbo na reta e esbarram de verdade. Quem está muito na frente alivia um pouco, e quem ficou para trás aperta: a prova fica disputada.
import * as THREE from 'three';
import { LINHA_DA_VOLTA } from './corrida-linha.js';

const lim = THREE.MathUtils.clamp, giro = a => Math.atan2(Math.sin(a), Math.cos(a)), suave = THREE.MathUtils.smoothstep;
export const PILOTOS = [{ id: 'piloto-1', nome: 'Zé Ladeira', qual: 'jipe', cor: '#8b3fc0', bone: '#f7c21a', ritmo: .97, arranca: 7.5 }, { id: 'piloto-2', nome: 'Tião Calota', qual: 'carro', cor: '#1b9b5a', bone: '#ffffff', ritmo: 1.03, arranca: 6.4 }, { id: 'piloto-3', nome: 'Nair do Turbo', qual: 'fusca', cor: '#e0b012', bone: '#d3121c', ritmo: 1, arranca: 6.8 }];
const PASSO = 1, CORRE = 7.35, TURBO = 10, LATERAL = 9.5, PERTO = .62; // metros entre os pontos da linha; a velocidade na reta e no turbo; quanto o pneu segura na curva (m/s²); de meio a meio, dois carros encostados

// a linha, de metro em metro a partir da largada, com a folga para cada lado e a velocidade que cabe em cada ponto
export function trajeto([lx, lz]) {
  let p = []; for (let i = 0; i < LINHA_DA_VOLTA.length; i += 4) p.push(LINHA_DA_VOLTA.slice(i, i + 4).map(n => n / 100));
  let k0 = 0, m = Infinity; p.forEach(([x, z], i) => { const d = Math.hypot(x - lx, z - lz); if (d < m) { m = d; k0 = i; } }); p = [...p.slice(k0), ...p.slice(0, k0)];
  const l = []; let falta = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); let s = falta; for (; s < d; s += PASSO) { const k = s / d; l.push({ x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, e: Math.min(a[2], b[2]), d: Math.min(a[3], b[3]) }); } falta = s - d; });
  const n = l.length, em = i => l[((i % n) + n) % n]; l.forEach((q, i) => { const a = em(i - 2), b = em(i + 2); q.r = Math.atan2(b.x - a.x, b.z - a.z); }); l.forEach((q, i) => { const curva = Math.abs(giro(em(i + 3).r - em(i - 3).r)) / (6 * PASSO); q.v = Math.min(20, Math.sqrt(LATERAL / Math.max(.004, curva))); });
  for (let r = 0; r < 2; r++) for (let i = n - 1; i >= 0; i--) l[i].v = Math.min(l[i].v, Math.sqrt(em(i + 1).v ** 2 + 2 * 7 * PASSO)); // freia antes da curva
  return { metros: n * PASSO, lista: l, em(d) { const i = Math.floor(d / PASSO), k = d / PASSO - i, a = em(i), b = em(i + 1); return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, r: a.r + giro(b.r - a.r) * k, e: a.e, d: a.d, v: a.v }; },
    // a quantos metros da largada está (x, z), procurando só entre de e ate
    onde(x, z, de, ate) { let m = Infinity, o = de; for (let d = Math.floor(de); d <= ate; d++) { const q = em(d), e = (q.x - x) ** 2 + (q.z - z) ** 2; if (e < m) { m = e; o = d; } } return o; } };
}

function piloto({ bone }) { // só do peito para cima, no tamanho de quem dirige
  const g = new THREE.Group(), p = (geo, cor, x, y, z) => { const o = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: cor })); o.position.set(x, y, z); o.castShadow = true; g.add(o); };
  p(new THREE.CapsuleGeometry(.07, .1, 4, 10), bone === '#ffffff' ? '#e2601a' : '#2b3350', 0, .17, 0); p(new THREE.SphereGeometry(.066, 14, 10), '#a8714a', 0, .335, .004); p(new THREE.SphereGeometry(.078, 16, 8, 0, Math.PI * 2, 0, Math.PI * .56), bone, 0, .345, -.004); p(new THREE.BoxGeometry(.11, .028, .012), '#1c2230', 0, .345, .068); return g; // capacete e óculos
}

export function rivais({ voo, cena, altura, trilho, vaga, rumo }) {
  let feitos = null, ativos = false, t = 0;
  const montar = () => { feitos = PILOTOS.map(p => { const m = voo.fantasma(p.cor, p.qual), gente = piloto(p); gente.position.set(...(m.banco || [0, .17, -.14])); m.corpo.add(gente); m.fogos = [-1, 1].map(l => { const f = new THREE.Mesh(new THREE.ConeGeometry(.045, .3, 8).rotateX(-Math.PI / 2).translate(0, 0, -.15), new THREE.MeshBasicMaterial({ color: '#6fc4ff', transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false })), [a, b, c] = m.fogo || [.07, .2, -.68]; f.position.set(l * a, b, c); f.visible = false; m.corpo.add(f); return f; }); m.g.visible = false; cena.add(m.g); return { ...p, m, g: m.g, x: 0, z: 0 }; }); };
  const pousar = (c, dt) => { // põe o modelo no chão: sobe, desce e inclina com a rua
    const s = Math.sin(c.r), k = Math.cos(c.r), h = altura(c.x, c.z), f = altura(c.x + s * .25, c.z + k * .25), a = altura(c.x - s * .25, c.z - k * .25), y = Number.isFinite(h) ? h : c.y; c.y = c.y === undefined || Math.abs(y - c.y) > 1 ? y : c.y + (y - c.y) * Math.min(1, dt * 14); const bico = Number.isFinite(f - a) ? lim(Math.atan2(f - a, .5), -.4, .4) : 0; c.bico = (c.bico || 0) + (bico - (c.bico || 0)) * Math.min(1, dt * 9);
    c.g.position.set(c.x, c.y, c.z); c.g.rotation.set(-c.bico, c.r, 0); c.m.corpo.rotation.set(lim(-c.ac * .012, -.1, .1), 0, lim(c.gira * c.v * .016, -.16, .16)); for (const q of c.m.rodas) { q.roda.rotation.x += c.v * dt / q.raio / c.g.scale.x; q.eixo.rotation.y = q.frente ? lim(c.gira * .35, -.45, .45) : 0; } c.m.chave.rotation.x -= c.v * dt * 1.2;
  };
  return {
    get ativos() { return ativos; }, get lista() { return ativos ? feitos : []; },
    alinhar() { if (!feitos) montar(); ativos = true; t = 0; feitos.forEach((c, i) => { const [x, z] = vaga(i); Object.assign(c, { x0: x, z0: z, x, z, y: undefined, r: rumo, d: -1.6 - Math.floor(i / 2) * 1.7, d0: -1.6 - Math.floor(i / 2) * 1.7, v: 0, ac: 0, gira: 0, lado: 0, quer: 0, pensa: 0, turbo: 0, carga: -4 - i * 3, tempo: undefined, sopro: 0, humor: Math.random() * 6 }); c.g.visible = true; pousar(c, 1); }); },
    guardar() { ativos = false; if (feitos) for (const c of feitos) c.g.visible = false; },
    // s: segundos de prova; eu: { d, x, y, z, v } de quem joga, ou null antes da largada
    quadro(dt, s, eu) {
      if (!ativos || dt <= 0) return; dt = Math.min(dt, .1); t += dt; if (!eu) return;
      for (const c of feitos) {
        const q = trilho.em(c.d), acabou = c.tempo !== undefined, atras = eu.d - c.d; c.carga += dt; c.pensa -= dt;
        const aperta = lim(1 + atras * (atras > 0 ? .009 : .008), .72, 1.14), vontade = CORRE * c.ritmo * aperta * (1 + Math.sin(t * .35 + c.humor) * .035); if (c.turbo > 0) c.turbo -= dt; else if (c.carga > 9 && q.v > 9 && trilho.em(c.d + 14).v > 8 && atras > -6 && !acabou) { c.turbo = 1.8; c.carga = 0; }
        let quer = Math.min(acabou ? Math.max(0, (trilho.metros + 9 + c.fila * 1.9 - c.d) * .9) : c.turbo > 0 ? TURBO : vontade, q.v * (.94 + c.ritmo * .06));
        // quem está logo na frente: troca de lado para passar, ou alivia
        for (const o of [...feitos, { ...eu, lado: eu.lado, jogador: true }]) { if (o === c) continue; const f = o.d - c.d, l = o.lado - c.lado; if (f > 0 && f < 3.4 && Math.abs(l) < .75) { if (c.pensa <= 0) { const p = o.lado + 1, m = o.lado - 1; c.quer = p <= q.e && (m < -q.d || Math.abs(p - c.lado) < Math.abs(m - c.lado)) ? p : m; c.pensa = .8; } if (f < 1.5) quer = Math.min(quer, Math.max(1.5, o.v * .97)); } }
        if (c.pensa <= -1.6) { c.quer = (Math.random() - .5) * 1.3; c.pensa = 1 + Math.random() * 2; }
        const era = c.v, r0 = c.r; c.v += lim(quer - c.v, -13 * dt, (c.turbo > 0 ? 11 : c.arranca * (1 - .75 * Math.min(1, c.v / 10) ** 2)) * dt); c.ac = (c.v - era) / dt; c.d += c.v * dt; const leva = lim(c.quer, -q.d, q.e) - c.lado; c.lado += lim(leva * 2.2, -1.5, 1.5) * dt * Math.min(1, c.v / 3); c.lado = lim(c.lado, -q.d - .1, q.e + .1);
        const p = trilho.em(c.d), anda = c.d - c.d0, k = suave(anda, 1, 13), x = p.x + Math.cos(p.r) * c.lado, z = p.z - Math.sin(p.r) * c.lado, nx = (c.x0 + Math.sin(rumo) * anda) * (1 - k) + x * k, nz = (c.z0 + Math.cos(rumo) * anda) * (1 - k) + z * k, dx = nx - c.x, dz = nz - c.z; if (Math.hypot(dx, dz) > .01) c.r += giro(Math.atan2(dx, dz) - c.r) * Math.min(1, dt * 12); c.x = nx; c.z = nz; c.gira += (giro(c.r - r0) / dt - c.gira) * Math.min(1, dt * 8);
        for (const f of c.m.fogos || []) { f.visible = c.turbo > 0; f.scale.setScalar(.8 + Math.random() * .6); }
        if (!acabou && c.d >= trilho.metros) { c.tempo = s; c.fila = feitos.filter(o => o.tempo !== undefined).length - 1; } pousar(c, dt);
        // encostou em quem joga: os dois sentem
        const ex = eu.x - c.x, ez = eu.z - c.z, e = Math.hypot(ex, ez); if (e < PERTO && Math.abs(eu.y - c.y) < .5 && e > .001) { const nX = ex / e, nZ = ez / e, forte = voo.esbarrar(nX, nZ, PERTO - e, Math.sin(c.r) * c.v, Math.cos(c.r) * c.v); c.v = Math.max(1, c.v - Math.max(0, (nX * Math.sin(c.r) + nZ * Math.cos(c.r)) * forte * .5)); c.v = Math.min(11, c.v + Math.max(0, -(nX * Math.sin(c.r) + nZ * Math.cos(c.r)) * forte * .4)); c.lado = lim(c.lado - (nX * Math.cos(c.r) - nZ * Math.sin(c.r)) * (PERTO - e), -q.d, q.e); c.quer = c.lado; c.pensa = .7; }
      }
    },
    // previsão de chegada de quem ainda está na pista quando a pessoa termina
    chegada: (c, s) => c.tempo ?? s + Math.max(.2, trilho.metros - c.d) / (CORRE * c.ritmo * .93),
  };
}
