# São Luiz do Paraitinga em 3D

Jogo de navegador: a cidade toda em 3D, começando pela Praça Oswaldo Cruz. Projeto separado do site do Carnaval (`../carnavalslp`), de onde veio o começo; o que mudar aqui não muda lá.

HTML, CSS e JavaScript puros (Three.js), sem build.

Testar: `python servidor.py` e abrir http://localhost:8123 (no celular, o IP do computador na mesma rede, porta 8123).

- `cidade.js`: terreno, construções, câmera e o modo passeio.
- `modelos.js`: igrejas, coretos e cruzeiro. `casario.js`: casarões da praça.
- `passeio.js`: o boneco e a área onde se pode andar. `sala.js`: as outras pessoas (Supabase Realtime, nada gravado, salas próprias `jogo3d-`). `conversa.js`: balões com frases prontas.
- `presenca.js` e `folioes.js`: um boneco dançando para cada visitante.
- `data/`: ruas, rio, matas e contorno das casas (`vista.json`), monumentos (`marcos.json`) e relevo (`relevo.json`). Construções: Microsoft Building Footprints (ODbL).
