# Fase 2 — recuperação, auditoria e continuidade

Data: 08/12/2026. Escopo: navegador, sem deploy, push, APK ou validação física.

## Estado encontrado antes de editar

Branch `main`, HEAD `4109021`, merge interrompido de `4eb9ddb` (`origin/main`). Seis commits locais e oito da outra linhagem desde `118c443`, com 13 arquivos em conflito e 15 arquivos já no index. Não havia alteração da `.gitignore`. Cópia dos arquivos originais, patches do worktree/index, status e entradas não mescladas em `.artifacts/phase2-recovery/initial-*` (ignorados; não incluir segredos no Git).

As duas linhagens implementam a Fase **6A.4**, não o redesign da Fase 2. Inspecionados código, refs e reflog, README, registros `stage-6a-product-evolution.md`, `stage-6a4-product-evolution.md`, `design-decisions.md`, tokens, motion, telas, componentes, testes e logo oficial. Os números históricos dos dois relatórios têm harnesses diferentes; não somar nem tratá-los como validação desta sessão.

Histórico local: `36eff2c`, `104829e`, `c0e2e3b`, `40cf3ca`, `21b0fe7`, `4109021`. Histórico recebido: `5066bee`, `4751716`, `262b14d`, `1d2ba07`, `534c4a0`, `0bff1f6`, `741dfd5`, `4eb9ddb`. Nenhum commit dessa lista entrega a Fase 2. Preservar ambas as linhagens.

## Auditoria inicial por requisito

Legenda inicial: **IV** implementado, mas não validado nesta sessão; **P** parcialmente implementado; **R** com problema/regressão; **N** não iniciado. No estado final, **CV** significa concluído e validado no escopo web local/testes descritos abaixo. **IV** final identifica validação integrada ou assistiva ainda pendente, embora os testes controlados tenham passado. Nenhum item foi classificado como concluído e validado apenas com base em documentação anterior.

| Área          | Requisito                          | Inicial | Final | Evidência inicial / lacuna                                            |
| ------------- | ---------------------------------- | ------- | ----- | --------------------------------------------------------------------- |
| Sistema       | Laranja/grafite/preto              | P       | CV    | `tokens.ts`: laranja e grafite; falta papel de preto profundo         |
| Sistema       | Barlow Condensed/Inter             | IV      | CV    | FontContext e fontes locais, escala centralizada                      |
| Sistema       | Tokens centralizados               | IV      | CV    | Cores, tipografia, espaços, raios, motion, breakpoints                |
| Sistema       | Espaçamento/hierarquia             | P       | CV    | Estrutura pronta; Home e estatísticas repetem superfícies claras      |
| Sistema       | Componentes reutilizáveis          | IV      | CV    | `ui`, Shell, SelectionCard, TournamentGrid, tournament                |
| Sistema       | Botões/cards/inputs/modais/estados | IV      | CV    | Foco, loading, erros, ConfirmDialog existentes                        |
| Sistema       | Contraste/acessibilidade           | P       | IV    | Papéis e labels existentes; verificar contraste e foco no navegador   |
| Home          | Identidade marcante                | P       | CV    | Logo e Barlow existentes; hero cinza pouco expressivo                 |
| Home          | Menos superfícies brancas          | P       | CV    | Canvas branco e cards semelhantes                                     |
| Home          | Laranja expressivo                 | P       | CV    | Restrito ao CTA e ilustração desktop                                  |
| Home          | Cards redesenhados                 | P       | CV    | Card reutilizável pronto; pouca distinção de status                   |
| Home          | Criar/entrar                       | IV      | CV    | Ambos CTAs levam a rotas reais                                        |
| Home          | Hierarquia                         | IV      | CV    | Hero, contadores, filtros, lista e vazio                              |
| Criação       | Fluxo/etapas                       | IV      | CV    | Três etapas, rascunho persistido e trava de envio                     |
| Criação       | Formatos                           | IV      | CV    | Mata-mata selecionável; formatos futuros explicitamente indisponíveis |
| Criação       | Seleção                            | IV      | CV    | SelectionCard com checked, ícone, foco e seleção                      |
| Criação       | Validação                          | IV      | CV    | Erros locais, sem HTTP por digitação                                  |
| Criação       | Resumo                             | IV      | CV    | Conferência antes de criar                                            |
| Participantes | Incluir/editar                     | R       | CV    | Merge quebra build; incoming acrescenta editar apelidos remotos       |
| Participantes | Nomes em telas pequenas            | IV      | CV    | Incoming põe ações em outra linha abaixo de 600 px                    |
| Participantes | Estados vazios                     | IV      | CV    | Slots vazios e formulário existentes                                  |
| Participantes | Checkpoint                         | R       | IV    | Dois contratos válidos conflitam; manter compatibilidade              |
| Participantes | Sincronização                      | R       | IV    | Realtime/client com marcadores; preservar revisão e journal           |
| Participantes | Não salvo                          | IV      | CV    | Contagem de rascunho, aviso e revisão explícita                       |
| Chaveamento   | Cards de confronto                 | IV      | CV    | MatchCard compartilhado                                               |
| Chaveamento   | Jogadores/vencedor                 | IV      | CV    | Avatar, vencedor com check, fundo e nomes                             |
| Chaveamento   | Rodadas                            | IV      | CV    | Árvore desktop e navegação mobile                                     |
| Chaveamento   | Placar legível                     | IV      | CV    | Score responsivo e suporte a nomes longos                             |
| Chaveamento   | Provisório/confirmado              | R       | IV    | Conflito de duas implementações; usar apenas preview do client        |
| Chaveamento   | Navegação responsiva               | IV      | CV    | Rolagem interna da árvore, rodadas e navegação anterior/próxima       |
| Campeão       | Layout marcante                    | IV      | CV    | ChampionReveal grafite/laranja existente                              |
| Campeão       | Hierarquia                         | IV      | CV    | Nome, resultado final, vitórias e ações reais                         |
| Campeão       | Marca                              | IV      | CV    | Mesmos tokens e tipografia                                            |
| Campeão       | Preparação para motion             | IV      | CV    | Sequência isolada, confirmação oficial e reduced motion               |
| Estatísticas  | Layout/hierarquia/marca            | P       | CV    | Dados e ranking prontos; métricas repetem cards brancos               |
| Web           | 320/375/390/768/1440               | P       | CV    | Config cobre quatro larguras; falta 390 e revalidar conjunto          |

## Referência e direção fixadas antes do visual

Refero ao vivo foi consultado e retornou `NO_SUBSCRIPTION`. Não há referência nova do catálogo inspecionada. Aplicam-se a identidade/logo oficial vista nesta sessão, o sistema existente e os guias locais `color.md`, `craft-details.md`, `visual-workflow.md` da habilidade Refero Design. Referências históricas SAP/Strava/Target/Apple Sports constam em `design-decisions.md`; não representam acesso novo nesta sessão.

Alvo: evolução direta do sistema Sports Arcade Clean existente. Preservar Barlow para impacto, Inter para leitura, canvas off-white e formulários claros, laranja para CTA/seleção/competição, grafite e preto em áreas de impacto. Manter logo completa original. Sem geração de imagens, nova intro, navegação flutuante ou novas animações. A geometria de chaveamento já existente explica o produto e será reaproveitada.

| Decisão                                  | Fonte                                | Papel e motivo                                         |
| ---------------------------------------- | ------------------------------------ | ------------------------------------------------------ |
| Hero grafite/preto e CTA laranja         | Brief + logo + tokens existentes     | Dar energia à Home sem escurecer formulários           |
| Canvas off-white, painéis brancos        | Brief + guia color                   | Separar superfícies mantendo leitura                   |
| Botão inverse compartilhado              | Guia color/craft + sistema existente | Texto e foco legíveis no hero escuro                   |
| Cards com status e score em hierarquia   | Brief + MatchCard atual              | Diferenciar disputa/vitória sem mudar regras           |
| Métrica principal escura em estatísticas | Brief + ChampionReveal atual         | Relacionar dados à identidade competitiva              |
| Validação incremental                    | Pedido                               | Resolver merge, validar base, depois mudar superfícies |

## Recuperação da base

Resolvida no merge local `8eba414`. Foram preservados ambos os contratos `checkpoint_participants` (deltas) e `confirm_participants` (lista editável), autorização, locks, revisão, recibos e migrations existentes. A migration **aditiva** `20261208000900_unify_participant_checkpoints.sql` permite ambos os eventos depois das duas 008, sem reescrever migrations já aplicadas. Ela ainda precisa ser validada no PostgreSQL desta sessão.

O backend calcula removidos pela diferença entre participantes atuais e finais, preservando identidade e vínculo durante renomeações. Mantém o início atômico nos dois contratos. Metadados do snapshot usam uma única função, `snapshotMetadata`.

O preview de resultado permanece no client, separado do cache oficial, com a tela consumindo `source.preview`. Não há segundo cálculo otimista na tela. Lista, chaveamento, estatísticas e campeão continuam usando o snapshot confirmado. Erro remove a projeção e mantém os números editados. Resposta tardia não redireciona uma tela que perdeu foco.

O cliente conserva proteção contra respostas/listas antigas, paginação com cursor e revogação durante o journal. `onReuse` do journal força reconciliação de recibos reutilizados; comandos novos confirmados aproveitam o snapshot sem refetch integral. O Realtime distingue competição de alterações de acesso, inclusive sinais atrasados já cobertos pelo snapshot, mantendo as leituras obrigatórias de token/rejoin.

Todos os cenários de componente do checkpoint local anterior foram preservados em `participant-checkpoint-compatibility.test.tsx`, adaptando somente o payload para a lista editável e o nome da ação de revisão. Os testes de resultado simulam o mesmo preview compartilhado usado pelo app; continuam verificando ausência de sucesso/campeão antecipado, rollback e valores preservados.

## Trabalho visual e funcional desta sessão

- Tokens: `surfaceContrast`, `controlBorder`, canvas off-white e texto secundário com contraste maior. Sem novas fontes, dependências ou alterações no motion.
- UI: variante compartilhada `inverse`, bordas de inputs/botões outline e seleção distinguíveis das divisórias decorativas.
- Home: hero preto com títulos brancos, laranja nos pontos de ação, arte de chaveamento existente adaptada ao fundo e entrada por código com contraste próprio.
- Torneios: headers de status distintos, título Barlow, score maior com números tabulares e borda/check no vencedor. Mantidos nomes completos, rotas e dados reais.
- Participantes: recuperada a edição remota recebida; acrescentada edição **local explícita** por “Salvar apelido”, com cancelamento. Nenhuma gravação durante a digitação do apelido. Identidade, vínculo, outros participantes e schema persistido v1 são mantidos. Não é permitido editar depois do sorteio.
- Estatísticas: progresso de partidas com destaque grafite/laranja; ranking permanece claro e sua rolagem horizontal continua dentro da tabela.
- Criação, navegação por rodada e campeão: implementação existente reaproveitada e revalidada; não foram refeitas.
- Playwright: projeto `mobile-390` e dois cenários de QA visual por largura, com screenshots e checagem de overflow, contraste real de textos representativos, teclado e edição persistida.

## Inventário da sessão

O commit de merge recupera os 29 arquivos listados por `git show --stat 8eba414`, incluindo alterações preexistentes das duas linhagens. Sua dimensão inclui o trabalho recebido, não apenas código novo desta sessão.

Alterações incrementais posteriores:

| Responsabilidade | Arquivos                                                                                                          |
| ---------------- | ----------------------------------------------------------------------------------------------------------------- |
| Tokens e UI      | `src/theme/tokens.ts`, `src/components/ui.tsx`, `SelectionCard.tsx`, `tournament.tsx`                             |
| Telas            | `src/screens/HomeScreen.tsx`, `LobbyScreen.tsx`, `StatsScreen.tsx`                                                |
| Edição local     | `src/store/useAppStore.ts`                                                                                        |
| Validação        | `playwright.config.ts`, `e2e/phase2-visual.spec.ts`, `tests/persistence.test.ts`, `backend/test/commands.test.ts` |
| Continuidade     | `README.md`, `docs/design-decisions.md`, os dois relatórios 6A.4 e este documento                                 |

`package.json`, lockfile, `.gitignore`, logo oficial, Metro/Worklets e `src/theme/motion.ts` não foram alterados.

## Resultado e reprodução

| Verificação                               | Resultado desta sessão                                                                                           |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| TypeScript app/backend                    | Aprovados                                                                                                        |
| ESLint                                    | Aprovado                                                                                                         |
| Jest completo                             | **234 testes / 36 suítes aprovados**, sem ignorar/remover cenários                                               |
| Backend unitário                          | **6 aprovados**, incluindo os dois contratos de checkpoint e rejeição de payloads cruzados/injeção               |
| Exportação web                            | Aprovada; fontes e logo locais mantidas                                                                          |
| Baseline recuperada                       | **233 Jest aprovados**; **10 execuções Playwright** (interface/campeonato em desktop e 320 px) antes do redesign |
| Primeiro incremento visual                | **10 execuções Playwright** aprovadas em desktop e 320 px antes de ampliar a matriz                              |
| Matriz local final                        | **75/75 execuções aprovadas**: 15 cenários × 5 larguras, zero skip, zero falhas, zero flaky; cerca de 6,9 min    |
| Captura após exportação final             | **10/10 aprovados**, sem falhas/skips/flaky; exportação do commit visual e capturas finais conferidas            |
| PostgreSQL/Auth/convites/multiplayer real | Na entrega visual inicial, Docker indisponível; resultados da retomada registrados abaixo                        |

Os 15 cenários da matriz abrangem Home, entrada por código, navegação, fontes/fallback, criação com validação e revisão, participantes, edição local, torneios 4/8/16, recarga e isolamento de estado, correção que invalida a final, chaveamento por rodada/árvore, campeão/estatísticas e lifecycle/reduced motion das apresentações **já existentes**. Não foram criadas novas animações.

Os casos de QA visual verificam ausência de overflow horizontal da página em cada tela capturada. A rolagem horizontal intencional permanece dentro da árvore/tabela. O contraste de textos representativos é calculado a partir do DOM renderizado: mínimo 4,5:1 para labels/ações selecionados e 3:1 para o título grande da Home. Os testes de teclado usam Enter para abrir a criação e adicionar participantes. O teste de persistência confirma ID, vínculo, demais participantes, rejeição de nomes inválidos e bloqueio após sorteio.

Evidências locais ignoradas pelo Git:

- `.artifacts/phase2-recovery/initial-*`: estado original, cópias e patches antes das alterações.
- `.artifacts/phase2-recovery/before-stage2-*.png`: capturas da base recuperada antes do visual.
- `.artifacts/phase2-recovery/jest-baseline.json`, `jest-final.json`: resultados completos Jest.
- `.artifacts/phase2-recovery/playwright-final.json`: matriz completa de 75 execuções.
- `.artifacts/phase2-recovery/playwright-export-review.json`: revisão de 10 execuções após a última exportação; `validation-summary.json` consolida os resultados.
- `.artifacts/phase2-evidence/{320,375,390,768,1440}/`: Home vazia/cards, três etapas da criação, participantes/nomes, chaveamento/confrontos/árvore, partida, campeão e estatísticas/ranking.

São **70 screenshots finais**: 14 estados em cada uma das cinco larguras. Exemplos: `390/home-empty.png`, `320/participants-names.png`, `1440/bracket-matches.png`, `1440/statistics-ranking.png` e `320/champion.png` dentro da pasta de evidências.

Capturas de 320, 375, 390, 768 e 1440 px foram inspecionadas nesta sessão quanto à direção fixada, tipografia, hierarquia, nomes e legibilidade. Isso não equivale a revisão humana ou certificação de acessibilidade.

Reprodução da validação local (dependências existentes, sem serviços externos):

```powershell
npm.cmd run typecheck
npm.cmd run backend:typecheck
npm.cmd run lint
npm.cmd test -- --silent
npm.cmd run backend:test
npm.cmd run build:web
$env:PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH = "$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
$env:PLAYWRIGHT_JSON_OUTPUT_NAME = '.artifacts/phase2-recovery/playwright-final.json'
node node_modules/@playwright/test/cli.js test e2e/interface.spec.ts e2e/tournament.spec.ts e2e/stability.spec.ts e2e/motion.spec.ts e2e/phase2-visual.spec.ts --reporter=list,json
```

Usado o Chromium já instalado, sem instalar navegador ou mudar dependências. O runner `tsx` do backend precisou de execução fora do sandbox: dentro dele, `uv_os_get_passwd` retornou `ENOMEM`; fora, os seis testes passaram. TypeScript, lint, Jest, export web e Playwright passaram no ambiente de trabalho normal.

## Commits e Git

- `8eba414` — `fix: reconcile participant checkpoints from interrupted merge` (merge; preserva as duas linhagens).
- `e8c2945` — `feat(ui): refine brand hierarchy and explicit participant editing`.
- `6d2e14a` — `test: validate visual phase across five web viewports`.
- Este relatório, os links de continuidade e README pertencem ao commit `docs: record phase two audit and web validation`.
- `9cd81ea` — `fix(db): preserve legacy checkpoint events during migration upgrade` (retomada com Docker).
- A documentação da retomada pertence ao commit `docs: record Docker checks and pending migration approval`.

Branch `main` preservada, merge concluído, escopo versionado e worktree limpo no fechamento (conferido por `git status --short` após o commit documental). Ambas as linhagens originais permanecem no histórico. Sem reset, clean, push ou deploy.

## Limites atuais e próximos passos

1. Na tentativa inicial, Docker estava indisponível. Após o usuário informar sua disponibilidade, a retomada confirmou Engine **29.9.2**, serviços saudáveis e portas publicadas apenas em `127.0.0.1`/`::1`. Nenhum container foi iniciado, parado ou reiniciado por esta retomada.
2. O banco existente está migrado até `20261130000800`; `20261204000800` e `20261208000900` continuam pendentes. A revisão automática de permissões **rejeitou** aplicá-las por serem uma alteração persistente de schema no banco existente sem autorização explícita. A ação não foi repetida nem contornada. A aplicação dessas duas migrations requer aprovação do usuário.
3. Depois dessa autorização, aplicar somente as migrations pendentes na stack local, conferir preservação dos registros existentes e repetir o runner Auth/convites e a matriz de navegador `cloud`, `invites`, `realtime` nas cinco larguras. Não alterar o histórico de migrations nem usar reset. Os testes de atualização em banco descartável já passaram.
4. Acessibilidade assistiva, Safari/Firefox e runtime Android/iOS não estão homologados. A verificação de contraste cobre os pares representativos explicitamente testados, não constitui certificação WCAG integral.
5. Floating Bottom Navigation permanece sem implementação. A entrega visual local pode ser revisada pelas evidências; o gate de regressão integrada pós-merge deve passar antes de encerrar a Fase 2 sem ressalvas e avançar à próxima implementação.

Comandos para a regressão integrada pendente, com Docker/stack já disponíveis:

```powershell
npm.cmd run backend:test:db:local
npm.cmd run backend:test:auth
$env:PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH = "$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
npm.cmd run test:auth:e2e -- e2e/auth.spec.ts e2e/cloud.spec.ts e2e/invites.spec.ts e2e/realtime.spec.ts
```

Os resultados da retomada abaixo distinguem os comandos aprovados da regressão ainda pendente. Não executar builds Android, testes físicos, push ou deploy como parte desta continuação.

## Retomada com Docker — 08/12/2026

O estado de entrada era `main` limpa em `36bdef5`. Antes de propor a atualização do banco local, foram conferidos o histórico de migrations, o CHECK de eventos, a saúde do Auth e as contagens existentes: **1 torneio, 8 participantes e 7 partidas**. Nenhum registro existente foi migrado ou removido.

### Falha encontrada e correção preparada

O runner original aplicava todas as migrations em tabelas vazias, e seus 54 testes passaram. Ao inserir um checkpoint legado **antes** de aplicar a migration recebida `20261204000800`, o upgrade falhou com PostgreSQL `23514`: o CHECK dessa migration aceitava `confirm_participants`, mas rejeitava os eventos `checkpoint_participants` da outra linhagem. A migration 009 não poderia corrigir uma execução que já tivesse parado na 04.

A 04, comprovadamente ainda **não aplicada neste banco local**, foi corrigida para aceitar os dois tipos de evento. Nenhuma migration aplicada no banco local foi reescrita. A 009 permanece para consolidar a compatibilidade em bancos que já tenham aplicado a outra 008. Grants/RLS de clientes não foram ampliados pela correção.

O novo `backend/test/migration-upgrade.ts`, integrado a `backend/test/run-database.ts`, recusa qualquer banco cujo nome não corresponda exatamente a `/mm_5a_test_[a-f0-9]{16}`. Ele grava um checkpoint legado com os serviços reais, aplica o restante das migrations e verifica preservação do snapshot/histórico, renomeação com o mesmo ID e replay do recibo antigo sem nova revisão. O teste falhou antes da correção e passou depois dela. Todas as fixtures desse cenário pertencem ao banco descartável do runner.

### Aplicação local proposta e bloqueada

| Migration pendente                                 | Efeito preparado                                                                                                         |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `20261204000800_participant_checkpoints.sql`       | UPDATE somente de `display_name` para o serviço restrito `matchmaking_command`; CHECK compatível com os dois checkpoints |
| `20261208000900_unify_participant_checkpoints.sql` | Consolidação do CHECK com os dois contratos; sem alteração dos dados competitivos                                        |

O comando proposto aplicaria apenas essas migrations na stack local e compararia contagens/hashes dos dados antes e depois. A revisão automática rejeitou a execução antes de iniciar o processo; portanto, os arquivos de evidência não contêm uma comparação pós-migração nem um resultado de aplicação. Não afirmar que o banco existente foi atualizado.

### Validação da retomada

| Verificação                                     | Resultado                                                                                    |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Docker/loopback/saúde do Auth                   | Aprovados                                                                                    |
| PostgreSQL descartável — execução inicial vazia | 54/54 aprovados                                                                              |
| Upgrade com checkpoint legado antes da correção | Falha reproduzida, `23514`                                                                   |
| PostgreSQL após correção                        | 54/54 aprovados + verificação de upgrade/eventos/identidade/replay aprovada                  |
| TypeScript backend e lint                       | Aprovados                                                                                    |
| Auth/convites reais no schema local antigo      | 13 aprovações e 2 falhas reportadas pelo Node (um subteste e seu teste pai)                  |
| Auth real no navegador, cinco larguras          | **10/10 aprovados**, zero falhas/skips/flaky; cadastro, perfil, isolamento A/B e recuperação |
| Torneios/convites/multiplayer no navegador      | Aguardam atualização do schema local                                                         |

O subteste que falhou tentou remover um participante vinculado e recebeu HTTP 500. O banco atual não concede UPDATE de `display_name` a `matchmaking_command`, e `saveParticipants` inclui essa coluna no UPDATE; o grant pertence à migration 04 pendente. Essa evidência é compatível com o schema desatualizado, mas a confirmação da resolução depende de repetir a suíte após a aplicação autorizada. A falha permanece aberta; não foi ignorada nem removida.

Evidências ignoradas: `.artifacts/phase2-integration/preflight.json`, `current-schema.json`, `database.log`, `database-run.json`, `auth.log`, `auth-run.json`, `auth-web.log`, `auth-web.json`, `auth-web-run.json`, `post-validation.json` e `summary.json`. Elas não imprimem credenciais do operador. Os testes reais criam e removem suas próprias contas/dados temporários; a consulta após todos os testes confirmou as mesmas contagens competitivas 1/8/7 da entrada. A exportação web final foi refeita com a URL estável de API local `http://127.0.0.1:8090`, sem conservar a porta efêmera do runner.

O bloqueio atual é a aprovação da atualização do banco local, não a disponibilidade do Docker. Floating Bottom Navigation permanece aguardando o gate integrado. Não houve push, deploy ou execução Android.
