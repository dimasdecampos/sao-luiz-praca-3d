// Em que o aviãozinho bate: copas, troncos, jerivás, postes, colunas do coreto, telão e o que houver de baixo (bancos, busto, cerquinhas). E a poeira da queda.
import * as THREE from 'three';

const POSTE = 3.6, ALTO = 6.7, MIOLO = .62, LATA = .75; // altura dos lampiões e dos refletores; quanto da copa segura o avião (roçar nas folhas não derruba); até onde vai o que é baixo

// coisas(): { tufos, arvores, jerivas, postes, altos, telao } da praça; cabe(x, z): não há nada no chão ali; colunas, coreto: ver brinquedos.js
export function batidas({ coisas, cabe, colunas, coreto }) {
  const junto = (x, z, ox, oz, r) => { const dx = x - ox, dz = z - oz; return dx * dx + dz * dz < r * r; };
  // o nome da coisa em que o ponto (x, y, z) está encostando, ou null; chao: a altura do piso ali; sob: atravessando o coreto por baixo do telhado; baixo: conta também o que é baixo
  return (x, y, z, chao, sob, baixo) => {
    const c = coisas();
    for (const t of c.tufos) { const r = t.r * MIOLO, dy = y - t.y; if (Math.abs(dy) < r && junto(x, z, t.x, t.z, Math.sqrt(r * r - dy * dy))) return 'na árvore'; }
    for (const a of c.arvores) if (y < a.y + a.alto && junto(x, z, a.x, a.z, a.grossura + .28)) return 'na árvore';
    for (const j of c.jerivas) if (y < j.y + j.H + .3 && junto(x, z, j.x, j.z, y > j.y + j.H - .6 ? .8 : .4)) return 'no jerivá';
    for (const [px, py, pz] of c.postes) if (y < py + POSTE && junto(x, z, px, pz, y > py + POSTE - .8 ? .45 : .32)) return 'no poste';
    for (const [px, py, pz] of c.altos) if (y < py + ALTO && junto(x, z, px, pz, .35)) return 'no poste';
    if (sob && y > coreto.piso - 1) { for (const o of colunas) if (junto(x, z, o.x, o.z, .3)) return 'na coluna do coreto'; if (y > coreto.piso + .8 && y < coreto.piso + 3.3) for (const o of c.telao) if (junto(x, z, o.x, o.z, .32)) return 'no telão'; }
    return baixo && y < chao + LATA && !cabe(x, z) ? '' : null;
  };
}

export function poeira(cena) {
  const N = 10, geo = new THREE.IcosahedronGeometry(1, 1), bolas = Array.from({ length: N }, () => { const o = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: '#d9cdb8', transparent: true, depthWrite: false })); o.visible = false; cena.add(o); return { o, t: 9, vx: 0, vy: 0, vz: 0 }; });
  return {
    soltar(p, forca = 1) { bolas.forEach((b, i) => { const a = i / N * 6.283 + Math.random() * .5; b.t = -i * .012; b.forca = forca; b.o.position.copy(p); b.vx = Math.cos(a) * (.8 + Math.random() * .7) * forca; b.vz = Math.sin(a) * (.8 + Math.random() * .7) * forca; b.vy = .3 + Math.random() * .8; }); },
    quadro(dt) { for (const b of bolas) { if (b.t > 1) { b.o.visible = false; continue; } b.t += dt; const k = Math.max(0, Math.min(1, b.t)); b.o.visible = b.t > 0; b.o.position.x += b.vx * dt * (1 - k); b.o.position.y += b.vy * dt * (1 - k); b.o.position.z += b.vz * dt * (1 - k); b.o.scale.setScalar((.06 + k * .22) * b.forca); b.o.material.opacity = .6 * (1 - k); } },
  };
}
