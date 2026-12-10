# Avavier: estado do projeto

## Objetivo
Um jogo 3D pequeno, low-poly e sem foco em realismo, para **explorar e construir o mundo de fantasia mágica** do usuário (worldbuilding). Escrever é cansativo para ele, então o jogo serve como caderno vivo do mundo. O ponto de partida é uma vila humana medieval comum, **Millbrook**, que depois vai se expandir para o que o usuário tem em mente.

## Preferências do usuário (seguir sempre)
- **Código** (identificadores e comentários) e **todo texto do jogo** em **inglês**.
- **Conversa** com o usuário em **português (pt-BR)**.
- Ele edita e joga também pelo **celular**, via GitHub Pages: os controles de toque precisam continuar funcionando.
- Gosta de sistemas que gerem histórias por conta própria: rotinas, economia, clima e personalidades.

## Técnica
- Sem build: **Babylon.js 9.38.1** carregado como global `BABYLON` pelo CDN jsdelivr (`<script>` no `<head>` do `index.html`). O código do jogo são **módulos ES** em `src/`, e o `index.html` só tem CSS, HTML e `<script type="module" src="src/main.js">`.
- Módulos ES não rodam em `file://`. No PC o usuário joga localmente com **`npm run dev`**: o `dev.js` é um servidor estático sem dependências (porta 5173, `PORT=` muda, sem cache) e abre o navegador. O `package.json` só tem esse script; não há build nem `node_modules`.
- Repositório: `jellas20dev/Avavier`. O site é https://jellas20dev.github.io/Avavier/ e o GitHub Pages publica a branch `main` a cada push.
- Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Depois do push, confirmar o deploy com `gh api repos/jellas20dev/Avavier/pages/builds/latest` e com `curl` no site, procurando algum identificador novo (num arquivo de `src/`, não só no HTML).

### Convenções do motor (`src/engine/`)
- `engine.js`: `B` (= BABYLON), `canvas`, `engine`, `scene` com **`useRightHandedSystem = true`** (as coordenadas são as mesmas da antiga versão Three.js), `camera`, luzes `hemi`/`sun`, `shadows`, `setLights(sol, hemi)` (converte intensidades no estilo Three) e `toScreen(x, y, z)` para os rótulos.
- `geometry.js`: classe `Geo` (triângulos soltos, flat shading) com geradores `box`, `cylinder`, `cone`, `icosahedron`, `sphere`, `torus`, `plane`, `circle`, `extrude`, `prism`, `merge`. As faces ficam anti-horárias vistas de fora; `triIndices` inverte na hora de mandar para a GPU, por causa do modo destro.
- `mesh.js`:
  - `mat(color, emissive, tag)` guarda os materiais em cache por cor. A `tag` cria uma cópia separada, usada em telhados, grama e folhagem para que a neve não pinte roupas. `glow` acende o emissivo; `liveColor` marca cores que mudam com o clima.
  - `group`, `meshOf`, `add`: as malhas nascem **sem buffers na GPU** (`srcGeo`). `mergeStatic()` junta as estáticas (cores lisas viram uma malha só com cor por vértice); `flush()`/`realize()` sobem o resto; `bake(root, keep)` junta as peças de um modelo (personagens, animais, cavalos, carroças).
  - Thin instances (`scatter`/`buildInstances`) precisam de uma `Geo` própria por malha (`clone()`), porque os buffers de instância ficam na geometria.
  - Colisores AABB (`addCollider(m, occludes)`, `colliders`; `occludes = true` só em paredes sólidas e corpos de casa, que escondem quem está atrás), `camBlockers`/`proxyMesh` (a câmera usa `pickWithRay`), `toWorld`, `worldMatrix`, `dispose`.
  - `mergeStatic()` junta **por chunk** (grade de `CULL.chunkSize` = 64 m, ou uma sala inteira, como o salão da taverna) e entrega cada pedaço ao `culling.js` sem subir para a GPU (o streaming sobe depois).
- `quadtree.js`: `QuadTree` genérico (`insert`, `queryRect`, `query(test)` com teste 0/1/2 por quadrado). É usado pelos chunks, pelos colisores (`world/collision.js`) e pelos oclusores.
- `culling.js`: o que se desenha a cada quadro (`updateCulling(x, z)` no loop, depois da câmera):
  - **Frustum e distância:** `scene.getActiveMeshCandidates` é trocado por uma lista tirada do quadtree (só os chunks dentro da vista e antes do fim da neblina). Malhas que se mexem continuam com o teste do próprio Babylon.
  - **Streaming:** os chunks ao alcance da vista sobem para a GPU na hora; os que estão logo depois da neblina sobem aos poucos (`uploadsPerFrame`); os muito longe são descartados, mas só os do mesmo espaço do jogador (entrar na taverna não descarrega a vila).
  - **Salas (`addRoom`, `roomAt`):** de dentro de uma sala nada de fora é desenhado, e vice-versa (é a oclusão por paredes).
  - **Personagens (`actorVisible`):** fora da vista, longe (`actorRange`), em outra sala ou atrás de uma parede (raio da câmera contra os oclusores, em software) não são desenhados nem animados. `cullNPCs()` e `cullAnimals()` aplicam isso depois da câmera.
  - **Sombras:** só entram no mapa de sombras as malhas num raio de `shadowRadius` do jogador.
  - `?nocull` desliga tudo para comparar; `cullStats()` e `whyHidden(x, y, z, h)` ajudam a depurar.
- Thin instances (`decor.js`) também são separadas por chunk; flores e plantações não são desenhadas além de 85 m.
- `vec3.js`: `Vec3` simples para posições de NPCs e jogador.
- Para esconder use `setEnabled(false)`, não `.visible`.

## Mapa dos módulos (`src/`)
**Ordem importa:** o `main.js` importa os módulos de dados e de mundo numa ordem fixa, porque o `rand()` com semente fixa decide o layout da vila. Qualquer coisa nova que use `rand()` antes do fim do mundo, ou uma troca de ordem, muda a vila inteira. A economia e o jogo usam outro gerador, `erand()`. A camada de mundo nunca importa a camada de jogo.

1. `config.js`: `CFG`, com velocidades e duração do dia (24 min reais).
2. `data/`:
   - `npcs.js`: `NPCS`, os 18 personagens especiais (Tamsin, a estribeira, é a mais nova), com aparência, falas, `schedule`, `spot` e `access`.
   - `villagers.js`: nomes, `PROFESSIONS` (12), `INTERESTS`, `FLOWERS`, `TREES` (com cores por estação em `keys`), `ANIMALS`, temperamentos e falas.
   - `calendar.js`: `CALENDAR` e `calendarInfo()`, calendário lunar de 13 meses × 28 dias, começando no Ano 21. A lua cheia cai no dia 15 e o Lightsday é o dia de descanso.
   - `seasons.js`: `SEASONS`, `MONTH_CLIMATE`, `WEATHER`, `FESTIVALS`, `JOB_SEASONS`, `INDOOR_JOBS`, `WEATHER_LINES`, `SEASON_WORK`.
   - `money.js`: `money()`, em que 1 coroa (cr) = 20 pratas (s) = 240 cobres (c), e todo valor no código é contado em cobre. Tabelas `PRICES`, `JOB_PAY`, `PAY_SEASON`, `TIERS`, `TOOLS`, `VALUABLES`, `GOODS` (quem vende o quê), `SPECIAL_ACCOUNTS` e `SHOP`.
   - `towns.js`: `MONEY_LINES`; `TOWNS` (Thornwick ao sul, Highcairn ao norte, Ironhollow a leste, Fernwatch a oeste, com notícias, mercadorias, passagem e estalagem), `HAUL` (o que os carroceiros entregam ou coletam, de quem, onde param, por estação), `HORSES` (raças à venda) e `RIDERS`.
3. `world/` (constrói a vila ao ser importado):
   - `common.js`: `rand`, `SPOTS`, a disposição das estradas, `lanePt(road, t, o)` e `ROAD_END` (116); as estradas continuam como trilhas até t 290, com placas para cada cidade.
   - `decor.js` (instancing, flores, placas), `ground.js` (chão, praça de raio 20, 4 estradas), `buildings.js` (`makeHouse`, só para taverna, capela e banco; chaminés). Com `ajar: <cor>` a porta fica entreaberta, com a fresta acesa por dentro (só a taverna).
   - `planner.js`: `planHome(h)` calcula cômodos e m² a partir da família (salão, despensa, quartos por idade/sexo, parlour/loft para sobra, `TRADE_ROOMS`: ala de ofício na frente ou puxado nos fundos) e decide 1 ou 2 andares (idosos sempre térreo). `describeHome` gera o texto do livro-razão.
   - `homes.js`: `buildHome` (sobrado com balanço, ala em L com vitrine, puxado, chaminé no salão, proxy invisível para a câmera).
   - `households.js` (`makeHousehold`, `HOUSES`, `HOUSEHOLDS`, `LOTS` a 45/67/89 ao longo de cada estrada, 17 do eixo), `animals.js`, `lots.js` (`buildLot`: cerca, jardim, horta, animais).
   - `tavern.js`: `buildTavernInterior` monta o salão da The Sleepy Boar como **uma área separada, longe do mapa, em (420, -420)** (16 × 11 m): balcão com barris e prateleiras, lareira com `PointLight` e a cabeça de javali, mesas com bancos, mesa redonda, banquetas, escada, lampiões, quadro de avisos, porta de dentro. Preenche `TAVERN`: `seats`, `bar` (Hilda), `stage` (Finn), `stairs`, `standing`, `doorIn` (porta de dentro), `arrive` (onde o jogador aparece), `doorOut` (frente da porta de fora), `flames`, `fireLight`, `lampLight`. `inTavern(x, z)` diz se um ponto está dentro. Sem `rand()`.
   - `landmarks.js` (taverna, capela, forja, fazenda, portão em z 101, banca de ervas), `plaza.js` (poço, bancas, bancos, lampiões), `trees.js`, `bank.js` (Casa de Contagem), `models.js` (`horseModel`, `animateHorse`, `cartModel`, `sitPose`), `stable.js` (estábulo e piquete, fora do portão).
   - `places.js`: `PLACES` (TAVERN, CHAPEL, PLAZA, BANK…); cada lugar sabe como chegar a uma estrada (`path`, `road`, `t`).
   - `merge.js`: chama `mergeStatic()` quando a vila está pronta.
   - `characters.js` (`makeCharacter`, `createHumanoid`, `animateRig`) e `collision.js`.

     | Lugar | Posição |
     |---|---|
     | Taverna The Sleepy Boar | (-24, -25) |
     | Capela | (28, -26) |
     | Forja | (24, 24) |
     | Fazenda | (-26, 26) |
     | Portão | z 101 |
     | Banca de ervas | (-24, 7.5) |
     | Casa de Contagem (banco) | (12.5, -25) |
     | Estábulo e piquete | (15.5, 111.5), fora do portão |

4. `game/` (sistemas do jogo). Esses módulos importam uns aos outros em ciclo, então **no nível do módulo só ficam declarações**. Qualquer código que faça algo ao carregar (criar malhas, ler outro módulo, montar listas) vai para `export function init()`, e o `main.js` chama os `init` na ordem certa. Variáveis que vários módulos alteram são objetos compartilhados (`jump`, `view`, `interaction`, `dialogue`, `travel`…), porque um módulo não pode reatribuir o `let` exportado de outro.
   - `time.js`: `gameTime`, `advanceTime(dt)`, `advanceHours(dh)`.
   - `sky.js`: `SKY_KEYS`, sol e sombras, lua com fase, estrelas.
   - `weather.js`: `climate`, com chuva e neve em partículas, neve acumulada, chão molhado, raios, fumaça das chaminés e fogueira de festival; os parâmetros de URL (`?month=…`).
   - `economy.js`: `ACCOUNTS`, com instituições (`TREASURY`, `CHAPEL`, `BANK`) e `PLAYER_ACC`. Funções principais: `pay`, `buy`, `bankVisit` e `bankNeed`. Ciclo: `endOfDay` e `endOfMonth`, `morningErrands` e `noonEconomy`, chamados por `updateEconomy()`.
   - `routines.js`: `desiredPlace(n)` (hora, lua, festival, clima, estação, idas ao banco e falta de dinheiro) e `buildRoute`.
   - `npcs.js`: `player`, spawn e IA dos NPCs (`updateNPC`, `separateNPCs`, `cullNPCs`, `contextLine()`). Um lugar do tipo `'serve'` pergunta `place.next(n)` para onde ir (a Bess).
   - `dialogue.js` (`choicesFor`, `choose`), `input.js` (teclado e toque, `view` da câmera), `player.js`, `camera.js`, `ui.js` (`updateUI`, rótulos), `trade.js` (compras e banco do jogador), `ledger.js` (livro-razão, tecla L).
   - `traffic.js`:
     - `traffic`: carroças, diligência e cavaleiros são "atores" com `def`, `pos` e `label`, então dá para conversar com eles (`actors()` junta os NPCs e o tráfego).
     - Rotas: `arrivalRoute` e `exitRoute` fazem os veículos andar pela pista, contornar o poço (`aroundWell`) e dar meia-volta.
     - Na parada, `vehicleArrived` faz a transação real: `pay` entre o morador e a conta da cidade.
     - `trafficRates` regula o movimento por hora, clima, Lightsday e festival; a diligência vem às 7h30 e às 13h30.
     - Carona: `rideWith` → `board`, e o jogador vai sentado na traseira (pula para descer).
     - Cavalo do jogador: `myHorse`, `buyHorse`/`sellHorse`, `toggleHorse` (H ou botão 🐎; se o cavalo estiver longe, ele vem trotando).
   - `travel.js`: `goToTown` e `leaveTown` passam as horas da viagem; a cidade é o painel `#journey` (`renderTown`), e o tempo para enquanto você está lá.
   - `wildlife.js`: `updateAnimal`, `updateBees`.
   - `tavern.js` (dados em `data/tavern.js`: `HOURS`, `MENU` com `kind: 'drink' | 'food'`, `CELLAR`, `RESTOCK`, `HOUSE_BREW`, `STEWS`, `SONGS`, `MYSTERY_RUMORS`, `CLOSING_LINES`, `GUEST_KINDS`, `SERVER`, falas):
     - Horário (`HOURS`, `tavernOpen()`, `hoursText()`): abre às 10h (meio-dia no Lightsday), últimos pedidos à 0h30, fecha à 1h. Fechada, a porta da frente fica trancada e fechada (`TAVERN.frontDoor`), as rotinas mandam o pessoal para casa, e quem ainda está lá dentro é posto para fora 15 min depois. Avisos no topo da tela com `toast()` (`#toast`).
     - Lugares: o lugar `tavern` é do tipo `'seat'` (`claimSeat`, `leaveSeat`, `poseSeated`); quem não acha lugar fica em pé no corredor. Hilda fica atrás do balcão e sobe a escada à noite; Finn toca no palco das 18h à meia-noite. `buildRoute` não sai na rua para andar dentro do mesmo prédio (`building` + `inner` nos lugares).
     - Adega (`cellar`): os moradores bebem ~30 canecas/dia (`endOfDay`), Hilda fabrica um pouco, e as carroças de Thornwick (cerveja) e Highcairn (queijo) reabastecem em `vehicleArrived`. Sem cerveja, ninguém compra.
     - Efeitos no jogador (`effects`, `speedFactor`, `wobble`): bem alimentado (+10% de velocidade), aquecido, descansado (quarto), alto/bêbado (anda torto, a câmera balança), com frio (abaixo de 2 °C, fora e sem estar aquecido: −15%). Aparecem em `#status` no HUD.
     - Escolhas: o menu da Hilda (submenu via `dialogue.sub`), fofoca (`gossip`, feita do estado real: dívidas, quem é rico, idas ao banco, o que as carroças trouxeram, notícias das cidades, festival chegando, mistérios tarde da noite), rodada para a casa, quarto; com os fregueses: pagar uma bebida (e ouvir fofoca) e dados (2c); com o Finn: pedir uma música.
     - Música: enquanto a taverna está aberta toca a gravação `assets/audio/tavern-music.mp3` (`<audio>` passando pelo Web Audio: lá fora sai abafada por um passa-baixa e some com a distância da porta; sem ninguém ouvindo, pausa). Pedir uma música ao Finn faz a banda parar enquanto ele toca sozinho o alaúde procedural (escala pentatônica, semente pelo título). Tudo só começa depois de um clique ou tecla.
     - Porta: `doorNear()` / `useDoor('in'|'out')`. Perto da porta aparece "[E] Go into the Sleepy Boar" (ou "Go outside"); E (ou o botão de falar no toque) escurece a tela (`#fade`), teletransporta o jogador e desmonta o cavalo. NPCs passam pela porta com um ponto `{teleport: true}` no `path` do lugar.
     - Por dentro: `climate.indoors` esconde chuva e neve e limita a distância da câmera a 5; a câmera é a terceira pessoa normal, com colisão nas paredes (camBlockers). O salão é a sala `'tavern'` do `culling.js`.
   - `guests.js`: forasteiros (`GUEST_KINDS`: tropeiro, peregrino, funileiro, mascate, mercenário, carvoeiro, carroceiro, menestrel). Chegam pela porta (mais à noite, na chuva, em festival e quando um cavaleiro para na taverna: `guestArrives(town)`), sentam, pedem uma bebida por hora (sai da adega, pago à Hilda com dinheiro que trouxeram da conta da cidade), vão embora em 1 a 3 h ou no fechamento e levam o troco de volta. Entram e saem do array `npcs` (schedule `'guest'`), e dá para conversar, pagar bebida e jogar dados com eles. A Bess (schedule `'server'`) leva as canecas do balcão para quem pediu e também anota pedidos do jogador.
5. `main.js`: imports na ordem, chamadas dos `init`, e o loop (`engine.runRenderLoop`: atualizações, câmera, `updateCulling` + `cullNPCs`/`cullAnimals`, `flush()` e `scene.render()`).
6. `assets/audio/`: a música da taverna (`tavern-music.mp3`, "Medieval Happy Music" da Tunetank).

## O que já existe (em ordem)
1. Personagem em 3ª pessoa que anda, corre e pula; controles de toque.
2. Vila medieval com praça, mercado, taverna, capela, forja e fazenda; NPCs especiais com falas.
3. Famílias procedurais: idade, sexo, profissão e interesses moldam a casa, o jardim, as flores, as árvores, os animais e a horta.
4. Ciclo de dia e calendário lunar. A rotina muda com lua nova, lua cheia (o poço brilha) e o Lightsday (culto na capela).
5. Estações e clima: temperatura, chuva, neve, tempestade e neblina, trabalho por estação, festivais e animais que se abrigam.
6. Economia:
   - Contas, bens, terras e animais de cada adulto; compras entre moradores; aluguel, impostos e dízimo; banco com juros e empréstimos.
   - O jogador compra, aluga quarto e usa o banco.
   - O livro-razão (L) mostra tudo isso.
7. Casas planejadas pela família: cômodos e área (≈55–210 m²) vêm de quem mora e do ofício; o valor da casa é proporcional à área.
8. Tráfego e viagem: carroças das 4 cidades vizinhas entregam ou coletam carga (com dinheiro de verdade, que aparece no livro-razão), cavaleiros passam ou param, e há a diligência da praça. O jogador viaja de carona, a pé ou a cavalo (pelo fim de qualquer estrada) e compra cavalos no estábulo.
9. Migração para **Babylon.js** com o código dividido em módulos ES (`src/`); visual igual ao da versão Three.js, com menos draw calls (personagens e animais juntados em poucas malhas).
10. **Tavern update:** a The Sleepy Boar tem interior com fregueses sentados, Hilda no balcão, Finn tocando alaúde (com som), cardápio por estação com efeitos reais (comida, calor, bebida, frio), adega abastecida pelas carroças, fofoca tirada da simulação, dados e rodadas.
11. **Tavern update 2 + desempenho:** horário de funcionamento (porta trancada, últimos pedidos, expulsão no fechamento), forasteiros que chegam e gastam, a Bess servindo as mesas, carta de bebidas maior (stout, hidromel, vinho, aguardente, chá; reabastecidos por carroças), música gravada; e culling por frustum, distância, salas e oclusão, chunks com streaming e quadtree (de ~1080 para ~540 draw calls na entrada da vila, de ~410 para ~100 dentro da taverna).

## Testes (Windows, sem Python, com node disponível)
- Sintaxe: `node --check` em cada arquivo de `src/`.
- Servidor local: um script node que serve a pasta do repositório (módulos não carregam por `file://`). Ele também gera uma página de debug que esconde `#click-overlay`, mostra erros em `#place` e injeta ganchos nos módulos (troca de texto por arquivo, com erro se o trecho sumir).
- O Edge headless renderiza só 1 a 3 quadros: os ganchos de posição e `act` precisam rodar **antes do primeiro quadro** (logo depois do `import` do `main.js`), não num `onAfterRender`. Para simular tempo, chame no `act2` as funções de update num laço (`advanceTime`, `updateNPC`, `updateGuests`...).
- Ganchos úteis na URL de debug:
  - `?px=&pz=` (posição inicial), `?yaw=&pitch=&dist=` (câmera), `?nocol` (câmera sem colisão);
  - `?warp=N` (simula N quadros antes de renderizar, para o tráfego andar) e `?follow=carter`;
  - `?act=<js>` e `?act2=<js>`: rodam código com todos os exports de `game/` à mão (via `with (G)`), por exemplo `goToTown('ironhollow','foot')`. Na página fica `window.G` e `window.__stats()` (malhas, malhas ativas, draw calls). Isso é necessário porque o tempo virtual do Edge quase não avança com SwiftShader.
- Visual: Edge headless.
  - Comando: `msedge.exe --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --window-size=1100,700 --virtual-time-budget=12000 --user-data-dir=<pasta nova> --screenshot=<arquivo> http://localhost:<porta>/debug.html?...`.
  - O processo volta antes de terminar, então é preciso esperar o PNG aparecer.
  - Usar nomes com timestamp e **nunca** `rm` com variáveis.
- Opções na URL (também no jogo normal) para pular para um momento: `?month=0-12&day=1-28&hour=0-24&weather=clear|cloudy|rain|storm|snow|fog`.

## Rumo / ideias para os próximos passos
- O mundo deve se expandir para além da vila humana, rumo à fantasia mágica do usuário. Há mistérios plantados para isso:
  - o poço que brilha no solstício;
  - a cerejeira sempre florida;
  - o pomar que floresceu duas vezes;
  - luzes verdes na floresta;
  - a superstição contra a cor azul;
  - a torre que sumiu.
- Possíveis sistemas:
  - itens e inventário com efeito real;
  - comércio de verdade entre o jogador e os NPCs;
  - relações entre os moradores;
  - missões;
  - outros povos e regiões;
  - magia.
- Desempenho no celular: cerca de 50 NPCs, cerca de 40 animais e partículas de clima. Vale testar.
- Pontos fracos conhecidos: na tempestade o céu ainda fica meio azulado; no festival a multidão esconde a fogueira; o dinheiro compra pouco além do quarto, cavalos e passagens; na taverna as pessoas sentadas não têm joelhos (perna reta).
