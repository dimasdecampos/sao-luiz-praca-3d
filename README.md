# São Luiz do Paraitinga em 3D

Jogo de navegador: a Praça Dr. Oswaldo Cruz em 3D para passear com o próprio boneco (abre já na praça). Projeto separado do site do Carnaval (`../carnavalslp`), de onde veio o começo; o que mudar aqui não muda lá.

HTML, CSS e JavaScript puros (Three.js), sem build.

Testar: `python servidor.py` e abrir http://localhost:8123 (no celular, o IP do computador na mesma rede, porta 8123).

- `cidade.js`: terreno, construções, câmera que segue o boneco e o teclado.
- `praca.js`: piso, calçadas e meio-fio, ruas de bloquete, faixas, canteiros, árvores, bancos, postes e o busto (referência: Street View 2025/2026, satélite e OpenStreetMap). `entorno.js`: as outras casas em volta da praça e ao lado da Matriz, levantadas das plantas reais: cada quadra vira uma fileira de lotes de frente para a rua, sem casa por cima de casa, e só entra a primeira fileira (a que se vê andando pela praça, pelo largo e pela pracinha).
- `modelos.js`: igrejas, coretos e cruzeiro. `casario.js`: casarões da praça (fachadas desenhadas uma a uma).
- `passeio.js`: o boneco e a área onde se pode andar. `sala.js`: as outras pessoas (Supabase Realtime, nada gravado, salas próprias `jogo3d-`). `conversa.js`: balões com frases prontas.
- `presenca.js` e `folioes.js`: um boneco dançando para cada visitante.
- `data/`: ruas, rio, matas e contorno das casas (`vista.json`), monumentos (`marcos.json`) e relevo (`relevo.json`). Construções: Microsoft Building Footprints (ODbL).
