// Os níveis do centro como são na rua (o usuário, 31/12/2026, e o Street View): a praça e as casas em volta dela no mesmo plano; a Matriz mais alta, no fim da escadaria; e a rua
// começando a subir ao lado da pracinha, até a esquina da ladeira do Rosário. O mapa de relevo tem um ponto a cada 20 m e punha a Casa da Cultura 2,5 m acima da praça.
const suave = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const PE = 3.05; // o pé da ladeira do Rosário, acima da praça
// tudo em metros acima da praça. Onde é plano: a praça, as fileiras de casas em volta e a esquina à direita da Matriz
const PLANA = [[-65, 19], [-33, -46], [0, -51], [73, -19], [66, -1], [59, 2], [46, 8], [34, 34], [43, 47], [35, 64], [0, 67], [-46, 45]];
const LINHAS = [ // [x, z, altura]
  [[37.8, -7.9, 0], [58, 1, 0], [61.7, 2.7, .1], [66.6, 9.2, .75], [71.8, 16.5, 1.4], [84.4, 24.9, 2.25], [92.2, 28, 2.7], [101, 31.5, PE]], // ao lado da pracinha
  [[66.6, 9.2, .75], [77.2, -5.7, 2.15], [84.5, -16.5, 3.4], [89.5, -24, 4.4]], // o começo da R. do Carvalho
  [[20.9, 32.1, 0], [26, 34.6, .15], [38, 40.4, 1.75], [46, 44.3, 1.9], [86.3, 63.7, 1.45]], // R. Cônego Costa Bueno, do outro lado da Matriz
  [[52, 28, 1.9], [86, 43.6, 2.25]], // debaixo da Matriz
  [[15.6, 43, 0], [13, 49.3, 0], [-6, 91, -.1], [-25.6, 133.3, -.3]], // o calçadão
];
// o que há em volta desce ou sobe junto, cada vez menos: [x, z, quanto]
const VOLTA = [[60, -28, -5.6], [48, -38, -4.6], [30, -40, -2.6], [75, -40, -5.4], [72, -8, -5.4], [84, -4, -4.6], [101, 31, -2.85], [115, -10, -2.85], [110, -45, -2.85], [150, -60, -2.85], [190, -110, -2.85], [156, -120, -2.85], [195, -50, -2.85], [140, 15, -2.85], [125, 60, -2.6], [100, 85, -2.5], [85, 115, -1.8], [55, 85, -1.7], [45, 65, -2.3], [70, 60, -2], [25, 95, -.8], [0, 0, 0], [-50, 0, 2.1], [-72, -10, 1.4], [-60, 35, 1.8], [-20, 60, .8], [-40, -45, 1.8],
  [0, 150, 0], [-110, 0, 0], [-100, 70, 0], [-60, -110, 0], [30, -110, 0], [270, -60, 0], [260, 60, 0], [170, 130, 0], [240, -170, 0], [150, -190, 0], [70, 170, 0], [0, 240, 0], [-60, 130, 0], [320, 200, 0], [-250, 0, 0], [0, -250, 0]];

// antes(x, z): o terreno do mapa; plano: a altura da praça; doRio(x, z): metros até a água. Devolve o terreno acertado
export function acertarNiveis(antes, plano, doRio) {
  const dentro = (x, z) => PLANA.reduce((r, [ax, az], i) => { const [bx, bz] = PLANA[(i + 1) % PLANA.length]; return (az > z) !== (bz > z) && x < ax + (z - az) / (bz - az) * (bx - ax) ? !r : r; }, false);
  const naLinha = (l, x, z) => { let d = Infinity, h = 0; for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], dx = b[0] - a[0], dz = b[1] - a[1], k = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), e = Math.hypot(x - a[0] - dx * k, z - a[1] - dz * k); if (e < d) { d = e; h = (a[2] || 0) + ((b[2] || 0) - (a[2] || 0)) * k; } } return [d, h]; };
  const beira = [...PLANA, PLANA[0]].map(([x, z]) => [x, z, 0]);
  function quanto(x, z) {
    const era = antes(x, z) - plano, rio = suave(3, 14, doRio(x, z)), longe = 1 - suave(230, 330, Math.hypot(x, z)); if (!rio || !longe) return 0;
    let soma = 0, pesos = 0; for (const [px, pz, v] of VOLTA) { const w = 1 / ((x - px) ** 2 + (z - pz) ** 2 + 60) ** 1.6; soma += v * w; pesos += w; }
    const base = era + soma / pesos * longe, perto = dentro(x, z) ? [[0, 0]] : [naLinha(beira, x, z)]; for (const l of LINHAS) perto.push(naLinha(l, x, z));
    let h = 0, q = 0, d = Infinity; for (const [e, v] of perto) { const w = 1 / (e * e + .05) ** 1.5; h += v * w; q += w; if (e < d) d = e; }
    return (base + (h / q - base) * (1 - suave(9, 28, d)) - era) * rio;
  }
  const P = 2, nos = new Map(), no = (i, k) => { const c = (k + 2048) * 4096 + i + 2048; let v = nos.get(c); if (v === undefined) nos.set(c, v = quanto(i * P, k * P)); return v; }; // de 2 em 2 metros, uma vez só
  return (x, z) => { if (x * x + z * z > 330 * 330) return antes(x, z); const fx = x / P, fz = z / P, i = Math.floor(fx), k = Math.floor(fz), u = fx - i, v = fz - k; return antes(x, z) + (no(i, k) * (1 - u) + no(i + 1, k) * u) * (1 - v) + (no(i, k + 1) * (1 - u) + no(i + 1, k + 1) * u) * v; };
}
