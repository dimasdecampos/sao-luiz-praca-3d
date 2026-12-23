// Onde o boneco sobe: a escadaria de pedra da Matriz (com o adro e o embasamento, como no Street View de jul. 2025)
// e a escada em meia-lua do Coreto Elpídio dos Santos, até o piso dele. altura(x, z) devolve a altura do piso nessas
// construções (Infinity onde é parede) ou null fora delas; o passeio só aceita passos de até um degrau.
import * as THREE from 'three';

const DEGRAUS = 11, PISADA = .42, ADRO = 2.6; // escadaria da Matriz
const SOBE = 2; // altura do adro sobre o pé da escada (alta e funda, como no Street View)

// local(x, z) de um ponto no sistema da construção: centro (cx, cz), eixo u para a frente
const local = (cx, cz, ux, uz, x, z) => { const dx = x - cx, dz = z - cz; return [dx * ux + dz * uz, -dx * uz + dz * ux]; };

// matriz: { x, y (=z), ux, uy, comp, larg } de data/marcos.json e a escala do desenho; sup(x, z): chão
export function escadas(cena, sup, matriz, escala, coreto) {
  const pedra = new THREE.MeshLambertMaterial({ color: '#8f8a80' }), pedraClara = new THREE.MeshLambertMaterial({ color: '#a8a296' });
  const pecas = new THREE.Group(); cena.add(pecas);

  // ---------- Matriz ----------
  const { x: cx, y: cz, ux, uy: uz } = matriz, F = matriz.comp / 2 * escala, Wc = matriz.larg * escala, Ws = Wc + 5;
  const fora = (k, lz = 0) => [cx + ux * k - uz * lz, cz + uz * k + ux * lz]; // ponto a k metros do centro, para a frente
  // o terreno é torto: a escada se apoia acima do canto mais alto, para aparecer inteira, e desce quantos degraus forem
  // precisos para chegar ao chão do lado baixo
  const beira = [];
  for (let lz = -Ws / 2; lz <= Ws / 2; lz += 1) for (const k of [F + ADRO + 2, F + ADRO + DEGRAUS * PISADA + .5]) beira.push(sup(...fora(k, lz)) + .15);
  const espelho = SOBE / (DEGRAUS + 1), adro = Math.max(...beira) + SOBE * .9;
  const pe = Math.min(...beira), n0 = Math.min(22, Math.ceil((adro - pe) / espelho));
  const fundo = Math.min(sup(cx, cz), pe) - 1.5;
  const bloco = (k0, k1, lz0, lz1, topo, mat) => { // caixa no sistema da igreja: de k0 a k1 para a frente, lz0 a lz1 de lado
    const o = new THREE.Mesh(new THREE.BoxGeometry(k1 - k0, topo - fundo, lz1 - lz0), mat);
    const [x, z] = fora((k0 + k1) / 2, (lz0 + lz1) / 2); o.position.set(x, (topo + fundo) / 2, z); o.rotation.y = Math.atan2(-uz, ux);
    o.castShadow = o.receiveShadow = true; pecas.add(o); return o;
  };
  bloco(-F - .5, F, -Wc / 2 - .6, Wc / 2 + .6, adro, pedra); // embasamento sob a igreja
  bloco(F, F + ADRO, -Ws / 2, Ws / 2, adro, pedraClara); // adro
  for (let k = 0; k < n0; k++) bloco(F + ADRO + k * PISADA, F + ADRO + (k + 1) * PISADA + .02, -Ws / 2, Ws / 2, adro - (k + 1) * espelho, k % 2 ? pedra : pedraClara);
  const ate = F + ADRO + n0 * PISADA;
  let dentro = null; // o piso de dentro da igreja (igreja-dentro.js), depois que ele é carregado
  const naMatriz = (x, z) => {
    const [k, lz] = local(cx, cz, ux, uz, x, z);
    if (Math.abs(lz) <= Wc / 2 + .6 && k > -F - .5 && k < F) return dentro ? adro + dentro(k, lz) : Infinity; // dentro da igreja
    if (Math.abs(lz) > Ws / 2 || k < F || k > ate) return null;
    if (k <= F + ADRO) return adro;
    const degrau = adro - Math.ceil((k - F - ADRO) / PISADA) * espelho;
    return degrau > sup(x, z) + .15 ? degrau : null; // abaixo do calçamento, anda-se no calçamento
  };

  // ---------- coreto: base de pedra, escada em meia-lua virada para (cos giro, -sin giro) e o piso ----------
  const { x: ox, z: oz, raio: R, giro, base: yc } = coreto, PISO = 1.81, n = Math.round(PISO / .31), h = PISO / n;
  const apoio = R * Math.cos(Math.PI / 8), cg = Math.cos(giro), sg = -Math.sin(giro); // a escada fica para (cg, sg)
  const raioDegrau = k => R * .19 + (n - 1 - k) * .36;
  const noCoreto = (x, z) => {
    const [lx, lz] = local(ox, oz, cg, sg, x, z), r = Math.hypot(lx, lz);
    if (r <= R * .91 - .35) return yc + PISO; // piso, dentro da grade
    if (lx >= apoio) { // degraus
      const d = Math.hypot(lx - apoio, lz);
      // o terreno sobe para o lado da Matriz: os degraus de baixo ficam sob o piso da praça
      for (let k = n - 1; k >= 0; k--) if (d <= raioDegrau(k)) return Math.max(yc + h * (k + 1), sup(x, z) + .15);
    }
    if (lz < 0 && lz > -apoio - 1.1 && Math.abs(lx) < R * .383 + .1 && lz < -apoio + .3) return Infinity; // a cerquinha ao lado
    if (r <= R * 1.06) return lx > 0 && Math.abs(lz) < R * .19 - .15 ? yc + PISO : Infinity; // a abertura da grade; o resto é base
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
  const pes = [{ p: cantos(-F - .5, F, Wc / 2 + .6), vai: 1.4, f: .5 }, { p: cantos(F, ate, Ws / 2), vai: .8, f: .4 }, { p: volta(ox, oz, R, Math.atan2(sg, cg) + Math.PI / 8, 8), vai: 1.2, f: .55 }, { p: volta(ox + cg * apoio, oz + sg * apoio, raioDegrau(0), 0, 24), vai: .7, f: .42 }];
  return { pes, altura: (x, z) => noCoreto(x, z) ?? naMatriz(x, z), pecas, alturaIgreja: adro, naIgreja, igreja };
}
