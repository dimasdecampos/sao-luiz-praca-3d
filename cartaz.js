// O cartaz do telão do coreto: com o filme desligado e programação marcada no painel, mostra a capa do YouTube, o dia e a hora do que vem.
// Vários vídeos marcados: um cartaz de cada vez. Nos últimos segundos, a contagem regressiva do cinema antigo.
import * as THREE from 'three';

const W = 1024, H = 576, TROCA = 8000; // ms em cada cartaz
const LOGO = 600; // segundos: faltando menos que isso, fica no cartaz do próximo e diz quanto falta
const curto = nome => nome.split(/\s+[|–]\s+/)[0].trim(); // "Filme (1969) | Filme completo com…" → "Filme (1969)"

export function cartaz(fonte) {
  let material = null, desenho = null, chave = '', pronto = false, pintei = 0;
  const capas = new Map();
  // a capa grande nem sempre existe (aí o YouTube manda uma cinza, pequena): fica a comum, sem as tarjas pretas
  const abrir = (id, qual) => new Promise(ok => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i.naturalWidth > 120 ? i : null); i.onerror = () => ok(null); i.src = `https://i.ytimg.com/vi/${id}/${qual}.jpg`; });
  const capa = id => { if (!capas.has(id)) capas.set(id, abrir(id, 'maxresdefault').then(i => i || abrir(id, 'hqdefault'))); return capas.get(id); };

  function linhas(c, texto, largura, max) {
    const saida = [''];
    for (const p of texto.split(/\s+/)) { const t = `${saida.at(-1)} ${p}`.trim(); if (c.measureText(t).width <= largura || !saida.at(-1)) saida[saida.length - 1] = t; else saida.push(p); }
    if (saida.length > max) { saida.length = max; saida[max - 1] += '…'; }
    return saida;
  }
  function preparar() {
    if (!material) {
      const tela = document.createElement('canvas'); tela.width = W; tela.height = H; desenho = tela.getContext('2d');
      const mapa = new THREE.CanvasTexture(tela); mapa.colorSpace = THREE.SRGBColorSpace; mapa.anisotropy = 4;
      material = new THREE.MeshBasicMaterial({ map: mapa, toneMapped: false });
    }
    material.map.needsUpdate = true; return desenho;
  }
  function pintar({ dia, hora, nome, video }, foto, falta) {
    const c = preparar(), letra = (peso, px) => { c.font = `${peso} ${px}px ${fonte}`; };
    c.fillStyle = '#1d1b18'; c.fillRect(0, 0, W, H);
    if (foto) { const a = foto.naturalWidth * H / W; c.drawImage(foto, 0, (foto.naturalHeight - a) / 2, foto.naturalWidth, a, 0, 0, W, H); }
    const g = c.createLinearGradient(0, H * .3, 0, H); g.addColorStop(0, 'rgba(15,13,11,0)'); g.addColorStop(.5, 'rgba(15,13,11,.82)'); g.addColorStop(1, 'rgba(15,13,11,.96)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // no alto: o nome da programação, se for diferente do nome do vídeo
    letra(700, 26); const alto = linhas(c, `🎬 ${curto(nome) === curto(video.nome) ? 'No telão do coreto' : curto(nome)}`, W - 130, 1)[0];
    c.fillStyle = 'rgba(15,13,11,.8)'; c.beginPath(); c.roundRect(28, 26, c.measureText(alto).width + 40, 50, 25); c.fill(); c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.fillText(alto, 48, 52);
    c.textBaseline = 'alphabetic';
    let y = H - 36;
    if (video.artista) { letra(600, 28); c.fillStyle = '#ddd5c6'; c.fillText(linhas(c, video.artista, W - 90, 1)[0], 44, y); y -= 44; }
    letra(800, 46); c.fillStyle = '#fff'; for (const l of linhas(c, curto(video.nome), W - 90, 2).reverse()) { c.fillText(l, 44, y); y -= 54; }
    letra(800, 60); c.fillStyle = '#ffcf4a'; c.fillText(hora ? `${dia}, ${hora}` : dia, 44, y - 10);
    if (falta) { const t = `Começa em ${falta}`; letra(800, 34); c.textBaseline = 'middle'; const l = c.measureText(t).width + 48; c.fillStyle = '#c8472b'; c.beginPath(); c.roundRect(W - l - 28, y - 62, l, 62, 31); c.fill(); c.fillStyle = '#fff'; c.fillText(t, W - l - 4, y - 30); }
  }
  const cenas = new Map(); // capa ou cena de um vídeo, limpa, para a foto
  return {
    // o que pôr no telão da foto: a página não pode copiar a imagem do tocador do YouTube, mas ele oferece a capa e três cenas (a 1/4, 1/2 e 3/4
    // do vídeo). parte: 0 a 1, onde o vídeo está. Promessa de um material, ou null
    async cena(id, parte) {
      const n = parte < .12 ? 0 : Math.min(3, Math.max(1, Math.round(parte * 4))), k = `${id} ${n}`;
      if (!cenas.has(k)) {
        const foto = (n && (await abrir(id, `maxres${n}`) || await abrir(id, `hq${n}`))) || await capa(id); if (!foto) return null;
        const tela = document.createElement('canvas'); tela.width = W; tela.height = H; const a = foto.naturalWidth * H / W;
        tela.getContext('2d').drawImage(foto, 0, (foto.naturalHeight - a) / 2, foto.naturalWidth, a, 0, 0, W, H);
        const mapa = new THREE.CanvasTexture(tela); mapa.colorSpace = THREE.SRGBColorSpace; mapa.anisotropy = 4;
        cenas.set(k, new THREE.MeshBasicMaterial({ map: mapa, toneMapped: false, fog: false }));
      }
      return cenas.get(k);
    },
    // lista: o que vem (programa.js); devolve o material do telão, ou null se não há nada marcado (ou o primeiro cartaz ainda está vindo)
    mostrar(lista) {
      if (!lista.length) { chave = ''; pronto = false; return null; }
      const logo = lista[0].falta < LOGO, x = lista[logo ? 0 : Math.floor(performance.now() / TROCA) % lista.length], s = Math.max(0, Math.ceil(x.falta));
      const falta = logo ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '', k = JSON.stringify([x.dia, x.hora, x.nome, x.video, falta]);
      if (k !== chave) { chave = k; capa(x.video.youtube).then(foto => { if (k === chave) { pintar(x, foto, falta); pronto = true; } }); }
      return pronto ? material : null;
    },
    // a contagem regressiva: cruz, círculos, o ponteiro que varre a cada segundo, o número, e a película tremida e riscada
    contar(resta) {
      const agora = performance.now(); if (agora - pintei < 60) return material; pintei = agora; chave = ''; pronto = false;
      const c = preparar(), n = Math.ceil(resta), volta = (n - resta) * Math.PI * 2, x = W / 2, y = H / 2, r = (a, b) => a + Math.random() * (b - a);
      c.fillStyle = '#1b1916'; c.fillRect(0, 0, W, H); c.save(); c.translate(r(-3, 3), r(-3, 3));
      c.fillStyle = '#c9c0ab'; c.fillRect(6, 6, W - 12, H - 12);
      c.fillStyle = '#968d79'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, W, -Math.PI / 2, -Math.PI / 2 + volta); c.closePath(); c.save(); c.clip(); c.fillRect(6, 6, W - 12, H - 12); c.restore();
      c.strokeStyle = '#26231e'; c.lineWidth = 4; c.beginPath(); c.moveTo(6, y); c.lineTo(W - 6, y); c.moveTo(x, 6); c.lineTo(x, H - 6); c.moveTo(x, y); c.lineTo(x + Math.sin(volta) * W, y - Math.cos(volta) * W); c.stroke();
      c.strokeStyle = '#f6f0e0'; c.lineWidth = 9; for (const q of [205, 240]) { c.beginPath(); c.arc(x, y, q, 0, Math.PI * 2); c.stroke(); }
      c.font = `800 ${n > 9 ? 270 : 330}px ${fonte}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#1b1916';
      const m = c.measureText(n); c.fillText(n, x, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
      c.restore(); c.textAlign = 'left'; c.lineWidth = 1.5;
      for (let i = 0; i < 3; i++) { const l = r(0, W); c.strokeStyle = `rgba(${i ? '20,18,15' : '255,250,235'},${r(.15, .5)})`; c.beginPath(); c.moveTo(l, 0); c.lineTo(l + r(-8, 8), H); c.stroke(); }
      c.fillStyle = 'rgba(20,18,15,.6)'; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(r(0, W), r(0, H), r(1, 4), 0, 7); c.fill(); }
      return material;
    },
  };
}
