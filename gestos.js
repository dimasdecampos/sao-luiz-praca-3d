// Gestos e foto: o botão 👋 abre acenar, dançar, bater palmas (os outros veem) e tirar uma foto da praça como ela está na tela.
import { rotular } from './icones.js';
import { janela } from './doca.js';

export const GESTOS = [['👋', 'Acenar'], ['💃', 'Dançar'], ['👏', 'Palmas']];
export const GESTO = 100; // pela rede o gesto vai como uma frase pronta de número alto: GESTO + qual (sala.js)
const INTERVALO = 1500; // ms entre dois gestos

// fazer(n): o meu boneco faz o gesto e os outros ficam sabendo; fotografar(): promessa de um canvas com a imagem
// ultra(andamento, parou): a mesma coisa, caprichada e demorada (ultra.js); null se a pessoa desistiu
export function gestos(area, { fazer, fotografar, ultra, doca }) {
  const novo = (tag, classe, pai, texto = '') => { const el = document.createElement(tag); el.className = classe; el.textContent = texto; if (tag === 'button') el.type = 'button'; pai.append(el); return el; };
  const bFoto = doca.item('foto', 'Foto', 3, 'doca-foto'), abrir = doca.item('gesto', 'Gestos', 4, 'gestos-abrir'), menu = novo('div', 'gestos-menu folha', doca.base); doca.barra.before(menu); menu.setAttribute('role', 'group'); menu.setAttribute('aria-label', 'Gestos');
  const avisar = janela(area, 'gestos', () => mostrar(false));
  const mostrar = sim => { if (sim) avisar(); menu.hidden = !sim; abrir.setAttribute('aria-expanded', sim); }; mostrar(false);
  abrir.addEventListener('click', () => { mostrar(menu.hidden); abrir.blur(); });
  let ultimo = -1e9;
  GESTOS.forEach(([emoji, nome], n) => { const b = novo('button', 'gesto', menu); novo('i', '', b, emoji); novo('span', '', b, nome); b.addEventListener('click', ev => {
    ev.currentTarget.blur(); mostrar(false); if (performance.now() - ultimo < INTERVALO) return; ultimo = performance.now(); fazer(n);
  }); });
  let tirando = false;
  const foto = async () => {
    mostrar(false); if (tirando) return; tirando = true; const tela = await fotografar().finally(() => { tirando = false; }), blob = await new Promise(ok => tela.toBlob(ok, 'image/jpeg', .92)); if (blob) revelar(blob);
  };
  // Foto abre a escolha: a normal, na hora, ou a ultrarrealista, que leva alguns segundos
  const tipos = novo('div', 'gestos-menu folha foto-tipos', doca.base); doca.barra.before(tipos); tipos.setAttribute('role', 'group'); tipos.setAttribute('aria-label', 'Tipo de foto');
  const avisarFoto = janela(area, 'foto', () => escolher(false)), escolher = sim => { if (sim) avisarFoto(); tipos.hidden = !sim; bFoto.setAttribute('aria-expanded', sim); }; escolher(false);
  bFoto.addEventListener('click', () => { bFoto.blur(); if (!tirando) escolher(tipos.hidden); });
  for (const [nome, detalhe, tirar] of [['Normal', 'Na hora', () => foto()], ['Ultrarrealista', 'Demora um pouco', () => caprichada()]]) { const b = novo('button', 'gesto', tipos); novo('b', '', b, nome); novo('small', '', b, detalhe); b.addEventListener('click', () => { b.blur(); escolher(false); tirar(); }); }
  async function caprichada() {
    if (tirando) return; tirando = true; fechar(); let parou = false, tela = null, falhou = false;
    const veu = novo('div', 'foto-revelando', area), caixa = novo('div', '', veu), texto = novo('p', '', caixa), barra = novo('progress', 'carga', caixa); barra.max = 1; texto.setAttribute('role', 'status');
    const desistir = novo('button', 'chip', caixa, 'Cancelar'); desistir.addEventListener('click', () => { parou = true; desistir.disabled = true; });
    try { tela = await ultra((v, t) => { barra.value = v; if (texto.textContent !== t) texto.textContent = t; }, () => parou); } catch (erro) { console.error(erro); falhou = true; }
    veu.remove(); tirando = false;
    if (falhou) { await foto(); const aviso = document.querySelector('.vista-foto'); if (aviso) aviso.prepend(novo('p', '', aviso, 'Este aparelho não conseguiu fazer a ultrarrealista. Esta é a foto normal.')); return; }
    const blob = tela && await new Promise(ok => tela.toBlob(ok, 'image/jpeg', .94)); if (blob) revelar(blob);
  }

  // a foto pronta: salvar ou compartilhar
  let fechar = () => {};
  function revelar(blob) {
    fechar();
    const url = URL.createObjectURL(blob), arquivo = new File([blob], 'praca-sao-luiz.jpg', { type: 'image/jpeg' });
    const el = novo('div', 'vista-foto', area); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Sua foto na praça');
    const img = novo('img', '', el); img.src = url; img.alt = 'Foto da praça';
    const linha = novo('div', 'foto-botoes', el);
    if (navigator.canShare?.({ files: [arquivo] })) rotular(novo('button', 'chip principal', linha), 'compartilhar', 'Compartilhar').addEventListener('click', () => navigator.share({ files: [arquivo] }).catch(() => {}));
    const salvar = rotular(novo('a', 'chip', linha), 'baixar', 'Salvar'); salvar.href = url; salvar.download = arquivo.name;
    const x = rotular(novo('button', 'chip', linha), 'fechar', 'Fechar'); x.addEventListener('click', () => fechar()); x.focus();
    const tecla = ev => { if (ev.key === 'Escape') fechar(); }; addEventListener('keydown', tecla);
    fechar = () => { el.remove(); removeEventListener('keydown', tecla); URL.revokeObjectURL(url); fechar = () => {}; };
  }
  return { foto };
}
