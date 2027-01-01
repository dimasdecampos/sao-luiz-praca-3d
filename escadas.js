// Onde o boneco sobe: a escadaria de pedra da Matriz (com o adro e o embasamento, como no Street View de jul. 2025)
// e a escada em meia-lua do Coreto Elpídio dos Santos, até o piso dele. altura(x, z) devolve a altura do piso nessas
// construções (Infinity onde é parede) ou null fora delas; o passeio só aceita passos de até um degrau.
import * as THREE from 'three';

const DEGRAUS = 11, PISADA = .42, ADRO = 2.6; // escadaria da Matriz
const ATRAS = .22; // quanto o embasamento sai atrás da igreja: a esquina dos fundos fica rente à guia da rua (guias.js)
const SOBE = 2.6; // altura do adro sobre o pé da escada (alta e funda, como no Street View)

// local(x, z) de um ponto no sistema da construção: centro (cx, cz), eixo u para a frente
const local = (cx, cz, ux, uz, x, z) => { const dx = x - cx, dz = z - cz; return [dx * ux + dz * uz, -dx * uz + dz * ux]; };

// matriz: { x, y (=z), ux, uy, comp, larg } de data/marcos.json e a escala do desenho; sup(x, z): chão
export function escadas(cena, sup, matriz, escala, coreto) {
  const pedra = new THREE.MeshLambertMaterial({ color: '#8f8a80' }), pedraClara = new THREE.MeshLambertMaterial({ color: '#a8a296' });
  const pecas = new THREE.Group(); cena.add(pecas);

  // ---------- Matriz ----------
  const { x: cx, y: cz, ux, uy: uz } = matriz, F = matriz.comp / 2 * escala, Wc = matriz.larg * escala, Ws = Wc + 5;
  const fora = (k, lz = 0) => [cx + ux * k - uz * lz, cz + uz * k + ux * lz]; // ponto a k metros do centro, para a frente
  // o terreno é torto: a escada se apoia acima do canto mais alto, para aparecer inteira. Os degraus vão todos de um lado ao outro e ficam um
  // pouco mais altos no lado baixo, para o último terminar rente ao calçamento na frente inteira
  const beira = [];
  for (let lz = -Ws / 2; lz <= Ws / 2; lz += 1) for (const k of [F + ADRO + 2, F + ADRO + DEGRAUS * PISADA + .5]) beira.push(sup(...fora(k, lz)) + .15);
  const adro = Math.max(...beira) + SOBE * .9, pe = Math.min(...beira), N = 13, ate = F + ADRO + N * PISADA;
  const NL = Math.round(Ws), naBeira = Array.from({ length: NL + 1 }, (_, i) => sup(...fora(ate + .1, (i / NL - .5) * Ws)) + .15); // o calçamento ao pé da escada
  const peDe = lz => { const f = Math.min(NL, Math.max(0, (lz / Ws + .5) * NL)), i = Math.min(NL - 1, Math.floor(f)); return naBeira[i] + (naBeira[i + 1] - naBeira[i]) * (f - i); };
  const topoDe = (k, lz) => adro - (k + 1) * (adro - peDe(lz)) / (N + 1); // a altura do degrau k (0: o de cima)
  const fundo = Math.min(sup(cx, cz), pe) - 1.5;
  const bloco = (k0, k1, lz0, lz1, topo, mat) => { // caixa no sistema da igreja: de k0 a k1 para a frente, lz0 a lz1 de lado
    const o = new THREE.Mesh(new THREE.BoxGeometry(k1 - k0, topo - fundo, lz1 - lz0), mat);
    const [x, z] = fora((k0 + k1) / 2, (lz0 + lz1) / 2); o.position.set(x, (topo + fundo) / 2, z); o.rotation.y = Math.atan2(-uz, ux);
    o.castShadow = o.receiveShadow = true; pecas.add(o); return o;
  };
  bloco(-F - ATRAS, F, -Wc / 2 - .6, Wc / 2 + .6, adro, pedra); // embasamento sob a igreja
  bloco(F, F + ADRO, -Ws / 2, Ws / 2, adro, pedraClara); // adro
  { // os degraus: o piso e o espelho de cada um, e as duas laterais
    const pos = { claro: [], escuro: [] }, em = (k, lz, y) => { const [x, z] = fora(k, lz); return [x, y, z]; }, face = (l, a, b, c, d) => l.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let k = 0; k < N; k++) {
      const l = k % 2 ? pos.escuro : pos.claro, a = F + ADRO + k * PISADA, b = a + PISADA;
      for (let i = 0; i < NL; i++) {
        const u = (i / NL - .5) * Ws, v = ((i + 1) / NL - .5) * Ws, yu = topoDe(k, u), yv = topoDe(k, v), bu = k < N - 1 ? topoDe(k + 1, u) : yu - .6, bv = k < N - 1 ? topoDe(k + 1, v) : yv - .6;
        face(l, em(a, u, yu), em(a, v, yv), em(b, v, yv), em(b, u, yu)); face(l, em(b, u, yu), em(b, v, yv), em(b, v, bv), em(b, u, bu));
      }
      for (const lado of [-1, 1]) { const z = lado * Ws / 2, y = topoDe(k, z), q = [em(a, z, y), em(b, z, y), em(b, z, fundo), em(a, z, fundo)]; face(l, ...(lado > 0 ? q.reverse() : q)); }
    }
    for (const [l, mat] of [[pos.claro, pedraClara], [pos.escuro, pedra]]) {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(l, 3));
      // as faces viradas para fora: a do primeiro degrau tem de olhar para cima
      geo.computeVertexNormals(); if (geo.attributes.normal.getY(0) < 0) { const p = geo.attributes.position; for (let i = 0; i < p.count; i += 3) { const t = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)]; p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, ...t); } geo.computeVertexNormals(); }
      const o = new THREE.Mesh(geo, mat); o.castShadow = o.receiveShadow = true; pecas.add(o);
    }
  }
  let dentro = null; // o piso de dentro da igreja (igreja-dentro.js), depois que ele é carregado
  const naMatriz = (x, z) => {
    const [k, lz] = local(cx, cz, ux, uz, x, z);
    if (Math.abs(lz) <= Wc / 2 + .6 && k > -F - ATRAS && k < F) return dentro ? adro + dentro(k, lz) : Infinity; // dentro da igreja
    if (Math.abs(lz) > Ws / 2 || k < F || k > ate) return null;
    if (k < F + .45 && Math.abs(lz) <= Wc / 2 + .6 && Math.abs(lz) > 1.05 * escala - .35) return Infinity; // rente à fachada só no vão da porta: meio corpo entrava na parede
    if (k <= F + ADRO) return adro;
    return topoDe(Math.min(N - 1, Math.floor((k - F - ADRO) / PISADA)), lz);
  };

  // ---------- coreto: base de pedra, escada em meia-lua virada para (cos giro, -sin giro) e o piso ----------
  const { x: ox, z: oz, raio: R, giro, base: yc } = coreto, PISO = 1.81, n = Math.round(PISO / .31), h = PISO / (n + 1); // o último degrau fica um espelho abaixo do piso
  const apoio = R * Math.cos(Math.PI / 8), cg = Math.cos(giro), sg = -Math.sin(giro); // a escada fica para (cg, sg)
  const raioDegrau = k => R * .19 + (n - 1 - k) * .36;
  const grade = R * .91 * Math.cos(Math.PI / 8) - .3, vao = R * .19 - .26; // até onde vai o meio do boneco: a grade é oitavada (num círculo, ele passava dela no meio de cada lado); vao: meia abertura no alto da escada
  const noCoreto = (x, z) => {
    const [lx, lz] = local(ox, oz, cg, sg, x, z), r = Math.hypot(lx, lz), ax = Math.abs(lx), az = Math.abs(lz);
    if (Math.max(ax, az, (ax + az) * Math.SQRT1_2) <= grade) return yc + PISO; // piso, dentro da grade
    if (lx >= apoio) { // degraus
      if (lx < apoio + .2 && az > vao && Math.hypot(lx - apoio, lz) <= raioDegrau(0)) return Infinity; // rente à parede da base, meio corpo entrava nela
      const d = Math.hypot(lx - apoio, lz);
      // o terreno sobe para o lado da Matriz: os degraus de baixo ficam sob o piso da praça
      for (let k = n - 1; k >= 0; k--) if (d <= raioDegrau(k)) return Math.max(yc + h * (k + 1), sup(x, z) + .15);
    }
    if (lz < 0 && lz > -apoio - 1.16 && ax < R * .383 + .25 && lz < -apoio + .3) return Infinity; // a cerquinha ao lado
    if (r <= R * 1.06) return lx > 0 && az < vao ? yc + PISO : Infinity; // a abertura da grade; o resto é base
    return null;
  };

  // a câmera também não entra na igreja (até o alto das torres)
  const naIgreja = (x, y, z) => { const [k, lz] = local(cx, cz, ux, uz, x, z); return y < adro + 22 * escala && Math.abs(lz) <= Wc / 2 + .3 && k > -F - .5 && k < F + .3; };
  // o sistema da Matriz, para montar o interior: k para a frente (a porta fica em k = F), lz para o lado, piso no adro
  const igreja = {
    F, W: Wc, adro, x: cx, z: cz, giro: Math.atan2(-uz, ux), fora, local: (x, z) => local(cx, cz, ux, uz, x, z),
    // altura(k, lz): altura do piso de dentro sobre o adro (Infinity: parede, banco, altar)
    abrir(altura) { dentro = altura; },
  };
  // o que encosta no chão, para a sombra de contato (praca.js)
  const cantos = (k0, k1, l) => [[k0, -l], [k1, -l], [k1, l], [k0, l]].map(([k, z]) => fora(k, z)), volta = (x, z, r, a0, m) => Array.from({ length: m }, (_, i) => [x + Math.cos(a0 + i / m * 2 * Math.PI) * r, z + Math.sin(a0 + i / m * 2 * Math.PI) * r]);
  const pes = [{ p: cantos(-F - ATRAS, F, Wc / 2 + .6), vai: 1.4, f: .5 }, { p: cantos(F, ate, Ws / 2), vai: .8, f: .4 }, { p: volta(ox, oz, R, Math.atan2(sg, cg) + Math.PI / 8, 8), vai: 1.2, f: .55 }, { p: volta(ox + cg * apoio, oz + sg * apoio, raioDegrau(0), 0, 24), vai: .7, f: .42 }];
  // a escadaria como barreira para o carrinho, junto com as guias (rebaixos.js): quem vem de fora encosta no primeiro degrau. Quem já está nela desce à vontade
  const ateEscada = (x, z) => {
    const [k, lz] = local(cx, cz, ux, uz, x, z), a = k - ate, b = Math.abs(lz) - Ws / 2, s = Math.sign(lz) || 1; if (a > 2 || b > 2 || k < F) return null;
    const canto = a > 0 && b > 0, m = canto ? Math.hypot(a, b) : Math.max(a, b), [nk, nl] = canto ? [a / m, s * b / m] : a > b ? [1, 0] : [0, s], nx = ux * nk - uz * nl, nz = uz * nk + ux * nl;
    return { d: m, nx, nz, px: x - nx * m, pz: z - nz * m, escada: true };
  };
  const escada = (x, z, x2, z2, cabe) => {
    const q = ateEscada(x2, z2); if (!q) return null; const d0 = ateEscada(x, z)?.d ?? 9; if (d0 < 0) return null;
    q.falta = cabe(q.nx, q.nz) - q.d; return q.falta <= 0 || q.d > d0 - 1e-6 ? null : q;
  };
  const comEscada = guias => ({ ...guias, escada, barra: (...passo) => guias.barra(...passo) || escada(...passo) });
  return { pes, comEscada, altura: (x, z) => noCoreto(x, z) ?? naMatriz(x, z), pecas, alturaIgreja: adro, naIgreja, igreja };
}
