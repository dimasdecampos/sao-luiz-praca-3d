// A exposição de fotos na pracinha, ao lado da Matriz: na rua, só uma câmera antiga de tripé. Quem chega perto e abre fica no meio de um
// círculo de fotos (circulo.js). Elas são de foto.slparaitinga.com, da categoria "Exposição da praça"; enquanto ela não existir ou estiver vazia, todas. As categorias do site giram embaixo delas.
import * as THREE from 'three';
import { rotular } from './icones.js';
import { URL_BASE, CHAVE } from './banco.js';
import { fundir } from './leve.js';

const CATEGORIA = 'exposicao da praca';
const SITE = 'https://foto.slparaitinga.com';
const PANORAMICA = 2.2; // mais larga que isto não entra: em quadrado sobraria só uma tirinha dela
const PERTO = 5, CARREGA = 20; // metros até o botão aparecer; metros para buscar a lista de fotos
const CAMERA = { x: 40.2, z: 4.6 }; // onde está a câmera de tripé

const simples = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const CAMPOS = 'id,titulo,arquivo,miniatura,largura,altura,autor:perfis!galeria_fotos_enviado_por_fkey(nome,nome_galeria),credito:galeria_autores(nome,perfil:perfis!galeria_autores_perfil_id_fkey(nome,nome_galeria)),cats:galeria_foto_categorias(galeria_categorias(nome,ordem))';
async function buscar() {
  const r = await fetch(`${URL_BASE}/rest/v1/galeria_fotos?select=${encodeURIComponent(CAMPOS)}&publicada=is.true&order=id.desc&limit=1000`, { headers: { apikey: CHAVE } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const imagem = c => `${URL_BASE}/storage/v1/object/public/galeria/${c.split('/').map(encodeURIComponent).join('/')}`;
  const veio = await r.json(), ordem = new Map(veio.flatMap(f => f.cats || []).filter(k => k.galeria_categorias).map(k => [k.galeria_categorias.nome, k.galeria_categorias.ordem ?? 99]));
  const todas = veio.filter(f => f.largura > 0 && f.altura > 0 && f.largura / f.altura < PANORAMICA && f.miniatura).map(f => {
    const c = f.credito, p = c ? c.perfil?.nome_galeria || c.perfil?.nome || c.nome : f.autor?.nome_galeria || f.autor?.nome;
    return { titulo: `${f.titulo?.trim() || 'São Luiz do Paraitinga'}${p ? ` · Foto: ${p}` : ''}`, link: `${SITE}/foto/${f.id}`, mini: imagem(f.miniatura), grande: imagem(f.arquivo), razao: f.largura / f.altura, cats: (f.cats || []).map(k => k.galeria_categorias?.nome).filter(Boolean) };
  });
  const escolhidas = todas.filter(f => f.cats.some(n => simples(n) === CATEGORIA));
  const grupos = new Map([...(escolhidas.length ? [['Exposição', escolhidas]] : []), ['Todas', todas]]), nomes = new Map(); // o que abre primeiro; depois, as categorias do site, na ordem de lá
  for (const f of todas) for (const n of f.cats) if (simples(n) !== CATEGORIA) nomes.set(n, [...(nomes.get(n) || []), f]);
  for (const [n, l] of [...nomes].sort((a, b) => ordem.get(a[0]) - ordem.get(b[0]))) grupos.set(n, l);
  return grupos;
}

// chao(x, z): altura do piso; circulo: onde as fotos aparecem (circulo.js)
export function exposicao(cena, area, { chao, circulo }) {
  const tinta = cor => new THREE.MeshLambertMaterial({ color: cor }), peca = (pai, geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; pai.add(o); return o; };
  const caixa = (a, b, c) => new THREE.BoxGeometry(a, b, c), cil = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n);
  const grupo = new THREE.Group(); cena.add(grupo); // o que se toca para abrir
  // ---------- a câmera antiga de tripé, apontada para a Matriz ----------
  { const c = new THREE.Group(), madeira = tinta('#7a4524'), escura = tinta('#4a2a17'), latao = tinta('#c99a3a'), couro = tinta('#3a1614'), preto = tinta('#17171a');
    for (let k = 0; k < 3; k++) { // as pernas, abertas a partir do prato
      const a = k * Math.PI * 2 / 3 + Math.PI / 6, de = new THREE.Vector3(Math.sin(a) * .1, 1.36, Math.cos(a) * .1), ate = new THREE.Vector3(Math.sin(a) * .58, 0, Math.cos(a) * .58), d = de.clone().sub(ate);
      const p = peca(c, cil(.032, .022, d.length(), 6), madeira, 0, 0, 0); p.position.copy(de).add(ate).multiplyScalar(.5); p.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      peca(c, cil(.03, .03, .05, 6), latao, ate.x, .03, ate.z);
    }
    peca(c, cil(.16, .16, .05), latao, 0, 1.38, 0); peca(c, caixa(.36, .05, .86), escura, 0, 1.43, .04);
    peca(c, caixa(.62, .62, .2), madeira, 0, 1.78, -.28); peca(c, caixa(.66, .05, .24), escura, 0, 2.1, -.28); peca(c, caixa(.66, .05, .24), escura, 0, 1.47, -.28);
    for (let k = 0; k < 7; k++) { const l = .5 - k * .028; peca(c, caixa(l, l, .045), k % 2 ? preto : couro, 0, 1.78, -.15 + k * .055); } // o fole
    peca(c, caixa(.42, .46, .06), madeira, 0, 1.78, .27);
    peca(c, cil(.13, .13, .16, 20), latao, 0, 1.78, .37).rotation.x = Math.PI / 2; peca(c, cil(.155, .155, .04, 20), latao, 0, 1.78, .46).rotation.x = Math.PI / 2;
    peca(c, cil(.1, .1, .02, 20), preto, 0, 1.78, .475).rotation.x = Math.PI / 2;
    c.position.set(CAMERA.x, chao(CAMERA.x, CAMERA.z), CAMERA.z); c.rotation.y = Math.atan2(68.6 - CAMERA.x, 35.5 - CAMERA.z); grupo.add(fundir(c));
  }
  grupo.updateMatrixWorld(true);

  let fotos = [], grupos = new Map(), qual = '', pedindo = false, pedi = -1e9, vez = 0;
  async function pedir() {
    if (pedindo || performance.now() - pedi < (fotos.length ? 5 * 60e3 : 20e3)) return;
    pedindo = true; pedi = performance.now();
    try { const l = await buscar(); if (!circulo.aberta || !fotos.length) { grupos = l; if (!grupos.has(qual)) qual = [...grupos.keys()][0]; fotos = grupos.get(qual); circulo.mudou(mostra); } } catch (e) { console.warn('Exposição sem as fotos:', e); } finally { pedindo = false; }
  }
  const mostra = { nome: 'Exposição de fotos', itens: () => fotos, dica: 'Arraste para girar. Toque numa foto para ver grande, ou numa categoria para trocar', espera: () => (pedindo ? 'Buscando as fotos…' : 'As fotos não vieram. Tente de novo daqui a pouco.'), textoLink: '↗ No site',
    filtros: () => [...grupos].map(([nome, l]) => ({ nome, n: l.length, ativo: nome === qual })), escolher(nome) { qual = nome; fotos = grupos.get(nome); }, flash: true, passeia: true, globo: true };
  const convite = document.createElement('div'); convite.className = 'vista-projetor'; convite.hidden = true; area.querySelector('.aqui').append(convite);
  const botao = document.createElement('button'); botao.type = 'button'; botao.className = 'chip'; rotular(botao, 'fotos', 'Ver a exposição de fotos'); convite.append(botao);
  const dista = p => Math.hypot(p.x - CAMERA.x, p.z - CAMERA.z);
  return {
    grupo, botao, obstaculos: [{ ...CAMERA, r: .75 }], diante: [CAMERA.x - 1.4, CAMERA.z + .6],
    get fotos() { return fotos; },
    abrir(distancia) { pedir(); circulo.abrir(mostra, distancia); },
    perto: p => dista(p) < PERTO,
    quadro(dt, p, solta) { if ((vez += dt) < .3) return; vez = 0; const d = dista(p); if (d < CARREGA) pedir(); convite.hidden = solta || circulo.aberta || d > PERTO; },
  };
}
