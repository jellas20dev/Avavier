# Avavier: estado do projeto

## Objetivo
Um jogo 3D pequeno, low-poly e sem foco em realismo, para **explorar e construir o mundo de fantasia mágica** do usuário (worldbuilding). Escrever é cansativo para ele, então o jogo serve como caderno vivo do mundo. O ponto de partida é uma vila humana medieval comum, **Millbrook**, que depois vai se expandir para o que o usuário tem em mente.

## Preferências do usuário (seguir sempre)
- **Código** (identificadores e comentários) e **todo texto do jogo** em **inglês**.
- **Conversa** com o usuário em **português (pt-BR)**.
- Ele edita e joga também pelo **celular**, via GitHub Pages: os controles de toque precisam continuar funcionando.
- Gosta de sistemas que gerem histórias por conta própria: rotinas, economia, clima e personalidades.

## Técnica
- Tudo fica em um único **`index.html`** (cerca de 3.500 linhas), sem build: **Three.js r160** via import map (CDN jsdelivr).
- Repositório: `jellas20dev/Avavier`, branch `main`. O site é https://jellas20dev.github.io/Avavier/, publicado pelo GitHub Pages a cada push.
- Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Depois do push, confirmar o deploy com `gh api repos/jellas20dev/Avavier/pages/builds/latest` e com `curl` no site, procurando no HTML algum identificador novo.

## Mapa do index.html (seções na ordem do arquivo, marcadas com `// ====`)
1. CSS e HTML: HUD (`#place`, `#clock`, `#weather`, `#purse`), diálogo (`#dlg-choices`), livro-razão (`#ledger`), controles de toque.
2. `CFG`: velocidades e duração do dia (24 min reais).
3. `NPCS`: os 18 personagens especiais (Tamsin, a estribeira, é a mais nova), com aparência, falas, `schedule`, `spot` e `access`.
4. Tabelas dos moradores: nomes, `PROFESSIONS` (12), `INTERESTS`, `FLOWERS`, `TREES` (com cores por estação em `keys`), `ANIMALS`, temperamentos e falas.
5. `CALENDAR` e `calendarInfo()`: calendário lunar de 13 meses × 28 dias, começando no Ano 21. A lua cheia cai no dia 15 e o Lightsday é o dia de descanso.
6. Clima: `SEASONS`, `MONTH_CLIMATE`, `WEATHER`, `FESTIVALS`, `JOB_SEASONS`, `INDOOR_JOBS`, `WEATHER_LINES`, `SEASON_WORK`.
7. Dinheiro: `money()`, em que 1 coroa (cr) = 20 pratas (s) = 240 cobres (c), e todo valor no código é contado em cobre. Tabelas `PRICES`, `JOB_PAY`, `PAY_SEASON`, `TIERS`, `TOOLS`, `VALUABLES`, `GOODS` (quem vende o quê), `SPECIAL_ACCOUNTS`, `SHOP` e `MONEY_LINES`.
   - Estradas para fora: `TOWNS` (Thornwick ao sul, Highcairn ao norte, Ironhollow a leste, Fernwatch a oeste, com notícias, mercadorias, passagem e estalagem), `HAUL` (o que os carroceiros entregam ou coletam, de quem, onde param, por estação), `HORSES` (raças à venda) e `RIDERS` (cavaleiro, mensageiro, mercador, peregrino).
8. Cena e helpers:
   - `mat(color, emissive, tag)` guarda os materiais em cache por cor. A `tag` cria uma cópia separada, usada em telhados, grama e folhagem para que a neve não pinte roupas.
   - Outros helpers: `add`, `rand` (com semente fixa, para a vila sair sempre igual), colisores AABB e `SPOTS`.
9. Mundo:
   - As estradas continuam como trilhas até t 290, com placas para cada cidade. `lanePt(road, t, o)` dá um ponto na pista (o = lado) e `ROAD_END` (116) marca onde começa a viagem.
   - Base: instancing (`scatter` / `buildInstances`), flores, chão e estradas (4 estradas a partir da praça, de raio 20). Lotes a 45/67/89 ao longo de cada estrada, 17 do eixo; portão em z 101.
   - Casas dos moradores: `planHome(h)` calcula cômodos e m² a partir da família (salão, despensa, quartos por idade/sexo, parlour/loft para sobra, `TRADE_ROOMS`: ala de ofício na frente ou puxado nos fundos) e decide 1 ou 2 andares (idosos sempre térreo). `buildHome` constrói a planta (sobrado com balanço, ala em L com vitrine, puxado, chaminé no salão) com um proxy invisível para a câmera. `describeHome` gera o texto do livro-razão. Lotes em `LOTS` (as árvores não nascem neles).
   - `makeHouse` (caixa simples) ficou só para taverna, capela e banco.
   - Famílias: `makeHousehold`, `buildLot(g, P, lot, h)`, `placeResidents`, com `HOUSES` (cada um com `plan`) e `HOUSEHOLDS`.
   - Construções:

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

   - A praça tem o poço, bancas, bancos e lampiões.
   - **Importante:** qualquer coisa nova que use `rand()` antes do fim do mundo muda o layout da vila. Por isso a economia usa outro gerador, `erand()`.
   - Seção HORSES AND CARTS: `bake(root, keep)` junta as malhas de um modelo por material (pernas e rodas ficam à parte); também tem `horseModel`, `animateHorse`, `cartModel` (com carga trocável) e `sitPose`.
   - `mergeStatic` mantém só posição e normal, porque as malhas do `bake` não têm uv.
10. `PLACES` (TAVERN, CHAPEL, PLAZA, BANK…): cada lugar sabe como chegar a uma estrada (`path`, `road`, `t`). Depois disso, `mergeStatic()` junta as malhas estáticas por material para ganhar desempenho.
11. Tempo, céu e clima:
    - Funções de tempo: `advanceTime(dt)` e `advanceHours(dh)`.
    - Céu: `SKY_KEYS`, lua com fase, estrelas.
    - Clima: o módulo `climate` com chuva e neve em partículas, neve acumulada, chão molhado, raios, fumaça das chaminés e fogueira de festival.
12. Economia: `ACCOUNTS`, com instituições (`TREASURY`, `CHAPEL`, `BANK`) e `PLAYER_ACC`.
    - Funções principais: `pay`, `buy`, `bankVisit` e `bankNeed`.
    - Ciclo: `endOfDay` e `endOfMonth`, `morningErrands` e `noonEconomy`, chamados por `updateEconomy()`.
13. `desiredPlace(n)`: as rotinas diárias levam em conta hora, lua, festival, clima, estação, idas ao banco e falta de dinheiro. `buildRoute` faz o NPC andar pelas estradas.
14. Spawn, IA dos NPCs (`updateNPC`, `separateNPCs`) e `contextLine()` (falas que dependem do contexto).
15. Diálogo com escolhas (`choicesFor`, `choose`), entrada de teclado e toque, jogador, câmera, compras e banco do jogador, livro-razão (tecla L) e `updateUI`.
16. Seção TRAFFIC (antes do loop):
    - `traffic`: carroças, diligência e cavaleiros são "atores" com `def`, `pos` e `label`, então dá para conversar com eles (`actors()` junta os NPCs e o tráfego).
    - Rotas: `arrivalRoute` e `exitRoute` fazem os veículos andar pela pista, contornar o poço (`aroundWell`) e dar meia-volta.
    - Na parada, `vehicleArrived` faz a transação real: `pay` entre o morador e a conta da cidade.
    - `trafficRates` regula o movimento por hora, clima, Lightsday e festival; a diligência vem às 7h30 e às 13h30.
    - Carona: `rideWith` → `board`, e o jogador vai sentado na traseira (pula para descer).
    - Cavalo do jogador: `myHorse`, `buyHorse`/`sellHorse`, `toggleHorse` (H ou botão 🐎; se o cavalo estiver longe, ele vem trotando).
17. Seção TRAVEL: `goToTown` e `leaveTown` passam as horas da viagem; a cidade é o painel `#journey` (`renderTown`), e o tempo para enquanto você está lá.
18. Loop principal.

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

## Testes (Windows, sem Python, com node disponível)
- Sintaxe: extrair o `<script type="module">` para um `.mjs` e rodar `node --check`.
- Visual: Edge headless.
  - Comando: `msedge.exe --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --window-size=1100,700 --virtual-time-budget=9000 --user-data-dir=<pasta nova> --screenshot=<arquivo> file:///...`.
  - O processo volta antes de terminar, então é preciso esperar o PNG aparecer.
  - Usar nomes com timestamp e **nunca** `rm` com variáveis.
- Usar uma cópia de debug da página: esconder `#click-overlay`, mudar a posição inicial do jogador e mostrar erros em `#place`.
- Na cópia de debug dá para injetar `?warp=N` (simula N quadros antes de renderizar, para o tráfego andar) e `?act=<js>` (eval no escopo do módulo, por exemplo `goToTown('ironhollow','foot')`), porque o tempo virtual do Edge quase não avança com SwiftShader.
- Opções na URL para pular para um momento: `?month=0-12&day=1-28&hour=0-24&weather=clear|cloudy|rain|storm|snow|fog`.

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
- Pontos fracos conhecidos: na tempestade o céu ainda fica meio azulado; no festival a multidão esconde a fogueira; o dinheiro compra pouco além do quarto, cavalos e passagens.
