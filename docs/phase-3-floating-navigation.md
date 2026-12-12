# Fase 3 — Floating Bottom Navigation

Início: 09/12/2026. Fechamento original: 10/12/2026. Nova auditoria de recuperação: 11/12/2026. Escopo: navegador local em 320, 375, 390, 768 e 1440 px. Sem push, merge em main, deploy, builds nativos ou testes físicos nas sessões aqui registradas.

**Concluída no escopo web local:** 250 Jest, 75 casos de regressão local, 25 específicos da navegação e 80/80 integrados aprovados. Foram geradas e revisadas 60 capturas finais. Os relatórios abaixo preservam também as falhas corrigidas das tentativas anteriores.

## Nova recuperação — 11/12/2026

O pedido de continuar uma sessão interrompida encontrou a implementação e seu fechamento já versionados. Entrada: `main`, HEAD `5d09889`, worktree limpo, sem merge interrompido ou alterações não commitadas. Foram conferidos os 15 commits recentes e todas as branches. `main`, `origin/main`, `feat/floating-navigation-phase3` e sua referência remota já apontavam para o mesmo `5d09889`. Isso é o estado encontrado, sem inferência sobre como essas referências avançaram desde o fechamento anterior. Esta sessão continuou na branch existente `feat/floating-navigation-phase3`; não criou branch, merge, rebase ou push.

Os três commits da Fase 3 foram preservados: `789b1a3` (implementação), `9a93f1d` (testes) e `5d09889` (documentação). O diff entre o commit testado `9a93f1d` e o HEAD de entrada contém somente README e dois documentos. Os relatórios anteriores foram lidos diretamente, incluindo `playwright-integrated-final.json` com 80 casos aprovados, zero falhas/skips/flaky e `integrated-final-run.json` com exit 0. Esses resultados pertencem à sessão anterior.

| Requisito auditado | Estado encontrado | Tratamento nesta retomada |
| --- | --- | --- |
| Cápsula grafite/laranja, ícones, contraste e desktop | Implementado, com testes anteriores | Preservado e submetido à nova validação web |
| Indicador persistente, rota real, interrupção e reduced motion | Implementado | Preservado; sem estado paralelo de seleção |
| Safe area, altura medida, teclado, rolagem e modais | Implementado no escopo controlado | Preservado e novamente exercitado no navegador |
| Rotas, retorno, rascunhos e torneios locais | Implementado | Preservado; sem mudanças nos providers, store ou parâmetros |
| Auth, nuvem, convites, checkpoints e Realtime | Implementado e coberto pelo gate anterior de 80/80 | Código conferido; nenhuma mudança funcional nesta sessão |
| Evidência de edição com viewport reduzida | Parcial: a captura podia ocorrer depois de perder foco por rolagem | Fixture corrigida para exigir edição focada e cápsula oculta |
| Recuperação da documentação e do estado atual do Git | Parcial: o estado final descrito era o de 10/12 | Atualizado com a entrada e as provas de 11/12 |
| Aparelhos, leitores de tela e outros navegadores | Não homologados neste escopo | Permanecem homologações separadas |

Foram relidos a continuidade da Fase 2, este documento, Shell/AppNavigation, os módulos de navegação, layout raiz, tokens, motion, hook de teclado e testes. Não foi demonstrado componente duplicado, funcionalidade incompleta ou bug no aplicativo. Não houve reimplementação. A revisão visual encontrou a lacuna na fixture descrita abaixo; a política de ocultar durante foco em campos foi mantida conforme o contrato existente.

Refero Design foi consultado novamente e retornou `NO_SUBSCRIPTION`. A referência travada permanece o sistema já implementado: cápsula grafite opaca, laranja na seleção, Inter/Ionicons existentes, logo original e navegação de desktop no cabeçalho. Os guias locais de motion, craft e revisão visual foram consultados. Nenhuma tela nova do catálogo foi inspecionada, e nenhuma direção visual nova foi introduzida.

TypeScript do app/backend, ESLint, a suíte completa **250/250 Jest em 37/37 suítes** e uma nova exportação web passaram nesta sessão. O export usa a API estável `http://127.0.0.1:8090`. A matriz local completa passou **100/100**, zero falhas/skips/flaky, em cerca de **7,9 minutos**, exit 0. São 75 casos existentes e 25 específicos da navegação, nas cinco larguras.

A inspeção da captura `create-editing-keyboard-viewport.png` revelou que a rolagem da simulação podia retirar o foco antes da imagem. A política existente `keyboardDismissMode="on-drag"` do ScrollView web também chama blur no encerramento da rolagem; uma prova isolada confirmou campo focado/barra oculta antes do scroll, campo sem foco/barra visível depois e ocultação correta ao refocar. Isso não demonstra defeito na navegação, mas tornava a evidência de edição incompleta. A fixture agora aguarda os 100 ms do encerramento de scroll da biblioteca, usando margem de 50 ms, refoca com `preventScroll` e exige foco e ausência da cápsula mobile **antes e depois** da captura. Nenhuma asserção anterior foi removida, e a política do aplicativo permaneceu intacta.

A primeira repetição dos 25 casos após esse reforço teve **24 aprovações e uma falha**, sem skips/flaky. O cenário de participantes em 390 px acionava `page.goBack()` imediatamente após o clique em Perfil, antes de a navegação registrar a entrada no histórico. O trace comprova retorno a **`about:blank`**, não perda do apelido no lobby. O teste passou a exigir URL `/profile` e seleção de Perfil antes de Voltar, e URL exata do lobby e seleção de Torneios depois. O mesmo contrato foi acrescentado ao retorno para criação. A asserção do apelido em edição permanece intacta. Relatório, screenshot e trace da falha foram preservados em `navigation.json`, `navigation.log` e `navigation-traces/`.

Após esses ajustes, o recorte completo de navegação passou **25/25**, zero falhas/skips/flaky ou erros globais, exit 0, em cerca de **1,3 minuto**. TypeScript do app e lint passaram novamente. A matriz inicial de 100 e esse recorte final são execuções separadas: a cobertura final consiste nos 75 casos de regressão existentes e nos 25 casos de navegação reforçados, sem somar repetições como novos casos.

| Verificação nova de 11/12 | Resultado |
| --- | --- |
| TypeScript app/backend, ESLint e export web | Aprovados; app/lint repetidos depois dos ajustes nos testes |
| Jest completo | **250/250**, **37/37 suítes** |
| Matriz local antes do reforço de fixture | **100/100**, zero falhas/skips/flaky |
| Primeira repetição da navegação | **24/25**; falha de sincronização do histórico preservada e corrigida |
| Navegação após todos os ajustes | **25/25**, zero falhas/skips/flaky |
| Capturas finais | **60**, 12 em cada largura |
| Gate integrado Auth/cloud/invites/Realtime | Resultado anterior **80/80** conferido; não executado nesta retomada |

As evidências desta retomada ficam separadas em `.artifacts/phase3-recovery-20261211/`, já coberta pela regra existente da `.gitignore`. `audit.json` registra os commits e referências; os logs de qualidade e `jest.json` registram as novas execuções. `playwright.json`, `playwright.log` e `playwright-run.json` preservam a matriz de 100 casos anterior ao reforço da fixture; `screenshots/` mantém suas capturas. Antes da captura, as 60 imagens da retomada anterior foram copiadas para `prior-after/`, preservando sua procedência. `keyboard-probe.json`/`.png` registram o diagnóstico. Nenhum backup, imagem ou script operacional é versionado.

`navigation-final.json`, `navigation-final.log` e `navigation-final-run.json` registram os 25 casos finais. `final/{320,375,390,768,1440}/` contém as **60 capturas finais**, todas renovadas por essa execução. Foram inspecionadas Home nas cinco larguras, Perfil/participantes/modal em 375, criação com safe area em 320/768, chaveamento em 320/390, estatísticas em 390/1440, rodapé em 320/768 e as imagens corrigidas de edição em 375/390/768. A Home anterior à Fase 3 e as capturas da retomada anterior foram usadas como comparação. A comparação SHA-256 encontrou **53/60 imagens idênticas** à retomada anterior; o manifesto e os resultados separados ficam em `validation-summary.json`. A viewport de 430 px e os insets continuam simulações no navegador; nenhuma captura representa teclado nativo ou homologação em aparelho.

Nenhuma operação de banco, migration, mudança de serviço/volume, build nativo ou teste físico pertence a esta retomada. O gate integrado não é repetido sobre código funcional inalterado; suas 80 aprovações anteriores não são somadas aos testes novos. As alterações versionadas desta retomada se restringem a `e2e/floating-navigation.spec.ts`, `README.md` e este documento. A pendência era recuperar e conferir a entrega existente, completar a evidência de edição, renovar as provas locais e atualizar o relato do Git.

**A Fase 3 permanece concluída no escopo web local definido.** Não há funcionalidade pendente de implementação nesta fase. O próximo passo é a revisão visual da entrega e o planejamento da Fase 4 em escopo próprio; leitores de tela, Safari/Firefox e runtime/aparelhos nativos seguem como homologações separadas. Os comandos de reprodução da seção histórica abaixo continuam válidos; para repetir somente o recorte alterado, use `node node_modules/@playwright/test/cli.js test e2e/floating-navigation.spec.ts --reporter=list,json`, com o Chromium existente e o export web preparados conforme aquela seção.

Commit novo de teste: **`2e8e1f0` — `test(ui): strengthen focused editing and back navigation evidence`**. README e esta continuidade integram **`docs: record phase three recovery verification`**. A branch de trabalho continua `feat/floating-navigation-phase3`; `main` permanece no `5d09889` encontrado na entrada. A conferência posterior ao commit documental registra status, referências e arquivos alterados em `git-final.json`, na pasta ignorada desta retomada, e no relatório final da conversa.

## Auditoria e direção antes da implementação

Entrada: `main` limpa em `0dcacb2`, dois commits à frente de `origin/main`. Criada a branch `feat/floating-navigation-phase3`. Relidos README, decisões visuais e continuidade da Fase 2; inspecionados Shell, Stack, rotas, tokens, motion, ícones Ionicons, hooks de teclado/reduced motion, criação e participantes. A logo completa em `assets/brand/logo.png` foi conferida visualmente.

A navegação anterior usa `router.navigate` para Início, Torneios e Perfil. Abaixo de 960 px, cada Shell monta uma barra branca em fluxo; desktop usa o cabeçalho. A montagem por tela impediria um indicador contínuo entre rotas. O hook de teclado só atende eventos nativos. Rascunho de criação pertence ao store persistido; edições remotas não confirmadas pertencem à tela, com as regras existentes de foco, confirmação e recarga.

Refero Design foi consultado nesta sessão e retornou `NO_SUBSCRIPTION`. Não foram inspecionadas novas telas do catálogo. A referência principal é o produto existente e sua logo, combinados com o briefing da cápsula. Apple é inspiração de acabamento e continuidade de movimento fornecida pelo pedido; as referências históricas em `design-decisions.md` não são apresentadas como nova pesquisa. Guias locais `craft-details.md` e `motion.md` fundamentam foco visível, alvos de toque, movimento breve e redução de movimento.

| Decisão travada | Fonte e papel |
| --- | --- |
| Cápsula grafite opaca, borda e sombra discretas | Briefing + `surfaceDark` existente; elevação sem blur ou dependência |
| Laranja no ícone, texto e detalhe do indicador selecionado | Logo + `primary`; seleção com rótulo e semântica além da cor |
| Inter e Ionicons existentes, três destinos reais | Sistema atual; criar campeonato continua ação separada |
| Indicador persistente guiado pela rota, 200 ms | Stack existente + motion.selection; nenhuma espera para navegar |
| Margens laterais/inferiores e largura máxima | Briefing; cápsula centralizada também no tablet, header no desktop |
| Safe area compartilhada com a reserva inferior | Sistema existente; uma única compensação no ScreenContainer |
| Ocultar durante foco em campo editável na web e teclado nativo | Briefing; não disputar espaço com a digitação, sem inferir teclado pelo user agent |

Preservar canvas, fontes, logo, telas, rotas e parâmetros local/cloud. Sem imagens novas, monograma, transparência/blur, biblioteca, haptics sem dependência, animações de competição ou reformulação de Auth/sincronização. O indicador não terá estado de seleção independente da rota. A barra será irmã persistente do Stack dentro dos providers existentes; nenhuma tela será reidentificada ou movida de provider. Desktop mantém AppNavigation no header.

## Auditoria da retomada — 10/12/2026

O pedido de recuperação encontrou a branch já existente em `9a93f1d`, com `789b1a3` preservado. Foram conferidos status/branch, os 15 commits recentes, os diffs pendentes, Shell/AppNavigation, os três módulos de navegação, tokens/motion, continuidade da Fase 2, relatórios JSON e o export. Não havia alteração não commitada em `src`, `app`, `e2e` ou `tests`; estavam pendentes somente `README.md`, `docs/design-decisions.md` e este documento ainda não rastreado. Nenhuma branch ou componente foi recriado.

| Item encontrado | Estado na retomada | Ação |
| --- | --- | --- |
| Cápsula, seleção por rota, microinterações e desktop | Concluído no código e nos relatórios da Fase 3 | Preservados |
| Safe area, teclado, reserva medida e rolagem | Concluído no escopo web/controlado documentado | Preservados |
| Rotas, rascunhos, checkpoints e integração | Concluído; matriz integrada 80/80 em `9a93f1d` | Relatório e integridade conferidos |
| Versionamento de código/testes | Concluído nos dois commits existentes | Commits preservados |
| README e continuidade final | Parcial, arquivos prontos ainda sem commit | Concluir e versionar nesta retomada |
| Homologação assistiva/aparelhos e próximas fases | Não iniciada neste escopo | Mantida como pendência separada |

Os 250 Jest, 75 casos anteriores, 25 específicos e 80 integrados descritos adiante pertencem à execução da **Fase 3**, com relatórios próprios; não são os resultados históricos da Fase 2. Já estavam concluídos quando chegou o novo pedido de retomada. A nova auditoria confere essa procedência e executa novamente o recorte de navegação e os checks de qualidade, registrados separadamente, sem repetir a matriz integrada sobre código inalterado. Somente documentação foi alterada depois dessa auditoria.

Checks novos da retomada: **TypeScript app e lint aprovados; 26/26 Jest em três suítes; 25/25 Playwright** em 320, 375, 390, 768 e 1440 px, zero falhas/skips/flaky, exit 0. `jest-recovery.json`, `playwright-recovery.json` e `integrity-recovery.json` registram essa execução e a comparação somente leitura das 17 tabelas. As 60 capturas foram renovadas novamente pelo recorte, com a Home 390 reinspecionada. O export estável existente foi usado, sem mudança de código, fixtures persistentes, migrations ou serviços. Nenhum bug novo foi encontrado nesta auditoria; restava fechar/versionar os três documentos.

## Estrutura, seleção e movimento

`src/components/navigation/NavigationFrame.tsx` mantém a cápsula como irmã do Stack, dentro dos providers de SafeArea, Auth, torneios remotos e fontes. `FloatingNavigation.tsx` separa estrutura, indicador e item; `destinations.ts` centraliza destinos e seleção. `tokens.navigation` concentra dimensões e sombra. `Shell.tsx` conserva cabeçalho/conteúdo e remove a barra por tela. A interface `AppNavigation` continua disponível para header e testes de compatibilidade.

`usePathname` é a única fonte de seleção: `/` seleciona Início; lista, criação e os grupos de torneio, partida e convite selecionam Torneios; perfil e o grupo Auth selecionam Perfil. O agrupamento explícito de Auth/convite elimina a ausência anterior de seleção nessas jornadas. Rotas fora desses grupos não selecionam destino nem exibem indicador. Pressionar um destino na sua rota exata não navega novamente. Pressionar Torneios dentro de um detalhe continua abrindo `/tournaments`, preservando a saída existente.

O indicador move sua translação em 200 ms com a curva `motion.easing.enter`; texto muda de cor em 160 ms e ícone selecionado usa escala 1,025. O toque tem opacidade imediata e escala 0,98. Mudanças rápidas cancelam a animação anterior. Primeira medição, redimensionamento e entrada a partir de rota sem seleção posicionam o indicador diretamente. Reduced motion aplica os estados finais sem transição; nenhum timing atrasa `router.navigate`. Reanimated existente é reutilizado. Não há haptics, pois não existe dependência instalada apropriada.

## Safe area, teclado e preservação de estado

Cápsula com altura inicial 74 px, itens de pelo menos 60 px, margem lateral 16 px, limite de largura 420 px e margem inferior 12 px, somadas aos insets do provider. A altura real é medida, inclusive quando o texto acessível expande a barra. O conteúdo reserva `altura medida + inset inferior + 12 + 16`, uma única vez; desktop usa a margem original. O ScrollView web recebe `scrollPaddingBottom` correspondente, permitindo rolagem automática até ações e à última linha do rodapé sem colocá-las sob a cápsula. Modais permanecem acima dela pelo mecanismo existente.

Na web, foco em input/textarea editável ou contenteditable oculta a cápsula; blur restaura. É uma política conservadora de edição, inclusive com teclado físico, sem tentar deduzir teclado por user agent ou resize. Eventos nativos de teclado iOS/Android continuam no hook existente. A reserva é mantida durante a edição para evitar saltos de rolagem; nenhuma segunda reserva é acrescentada. Resize, sozinho, não oculta a barra. O cabeçalho desktop permanece disponível.

O Stack, opções de transição, `router.navigate`, providers, IDs e parâmetros de origem permanecem. Não foram adicionados efeitos de fetch/Realtime nem chaves que remontem telas. Rascunhos de criação continuam no store persistido; edições de participantes e resultados continuam sob os contratos existentes. O teste de nuvem faz Perfil → Voltar para o lobby exato com `source=cloud`, mantém o apelido não confirmado e comprova zero POST de comando antes da confirmação. Recarga não é apresentada como persistência de rascunho remoto: mantém a regra existente de recuperar somente o snapshot oficial.

## Provas desta fase

Resultados desta execução; os números históricos da Fase 2 não são utilizados como validação nova.

| Verificação | Resultado novo |
| --- | --- |
| TypeScript app/backend e ESLint | Aprovados |
| Jest completo | 250/250 testes, 37/37 suítes |
| Recorte navegação/mobile/altura medida | 26/26 testes, três suítes |
| Auth/convites reais | 15/15, zero falhas/skips |
| Regressão local existente | **75/75** no relatório da segunda execução completa de 100 casos |
| Cenários específicos de navegação | **25/25** na repetição final dos cinco cenários × cinco larguras, zero falhas/skips/flaky |
| Matriz integrada Auth/cloud/invites/Realtime | **80/80**, zero falhas/skips/flaky, em 18,1 min, exit 0, sobre `9a93f1d` |
| Exportação final | Aprovada com API estável `http://127.0.0.1:8090`; 24 arquivos inspecionados sem dados privados do operador |
| Integridade e acesso após todos os testes | Hashes/contagens das 17 tabelas iguais à entrada; asserções SQL, ACLs de tabelas e políticas aprovadas |

O recorte novo de navegador verifica geometria e contraste renderizados, alvos de toque, foco/Enter, seleção por rota, cliques repetidos, persistência do mesmo nó da cápsula, Voltar/Avançar, Auth e rota inválida, criação e recarga, viewport reduzida de edição, safe area simulada no provider real, edição local, modal, árvore, estatísticas/rodapé, movimento intermediário real do indicador e reduced motion. O carregamento atrasado de uma rota é testado na navegação mobile; desktop conserva seu header por tela. A matriz anterior de 15 cenários por largura é repetida integralmente, incluindo resultados, lifecycle e isolamento.

### Falhas e ajustes preservados

A primeira prova focada (oito execuções) teve três falhas: contagem de abas incluía as abas internas do torneio, e duas provas de rolagem demonstraram alinhamento de conteúdo sob a barra. A contagem passou a ser restrita à navegação principal; a implementação recebeu `scrollPaddingBottom`. As oito execuções repetidas passaram. Em revisão, a reserva fixa foi substituída pela altura medida; o teste de expansão falhou antes e passou depois do ajuste.

A primeira matriz completa terminou com **84 aprovações e 16 falhas**. Quinze falhas pertenciam aos novos seletores que também encontravam telas ocultas mantidas pelo Stack ou à tentativa de exercer o header desktop enquanto a tela estava suspensa. Eles passaram a exigir a tela visível; capturas também aguardam conteúdo real, pois a cápsula persistente já está disponível enquanto a rota carrega. A prova de carregamento bloqueado se aplica à cápsula mobile; desktop conserva o comportamento existente, com cabeçalho dentro da tela.

A outra falha ocorreu na inclusão rápida por Enter no cenário visual anterior: a linha do participante podia renderizar antes da conclusão do handler assíncrono. O teste conserva a confirmação do nome e também espera o campo ficar vazio antes da inclusão seguinte, comprovando a conclusão visível da operação. Nenhuma mudança foi feita em Lobby/engine para essa espera.

A segunda execução completa de 100 casos terminou com **99 aprovações e uma falha**, sem skips/flaky. Os **75 casos anteriores passaram**. A única falha foi a coordenada absoluta `< 40` usada pelo teste novo de motion: a cápsula centralizada do tablet começa em x=174, com indicador em x=185. A prova agora compara o centro do indicador ao centro real da aba Início; continua exigindo posições intermediárias e o estado final reduced motion. Todos os **25 casos novos foram repetidos e passaram**, sem falhas/skips/flaky. Isso constitui cobertura aprovada de **75 casos de regressão + 25 casos específicos**, em relatórios separados; não é declarado como uma execução única de 100/100. Nenhum cenário anterior foi removido, ignorado ou teve suas asserções reduzidas. Relatórios e traces das tentativas ficam preservados.

### Evidências e reprodução

Evidências ignoradas em `.artifacts/phase3-navigation/`. `before/{320,375,390,768,1440}/` contém dez capturas novas de Home/Perfil do export original, com metadados em `baseline.json`. `after/` recebe Home, lista, Perfil, criação, edição com viewport de teclado, safe area simulada, participantes, modal, chaveamento/árvore, estatísticas e rodapé. A simulação de teclado não é uma captura de teclado nativo.

São **60 capturas finais**, 12 por largura, além das dez de comparação. Foram inspecionadas Home 390 antes/depois, participantes 375/390, criação com safe area e árvore em 320, rodapé/ranking em 768 e Home/Perfil/estatísticas em 1440. As esperas de conteúdo eliminaram capturas prematuras vazias; o alvo da prova de rodapé passou a ser a última linha, confirmando que ambas ficam acima da cápsula. A árvore conserva rolagem interna; a navegação de desktop permanece no header. Essas inspeções não substituem aceite humano ou homologação assistiva.

`playwright-initial.json`/`playwright-second.json` preservam a prova focada inicial e sua correção; `playwright-local-first.json` mantém os 84/100; `playwright-local-final.json` e `local-final.log` mantêm os 99/100, com a regressão anterior integralmente aprovada. `playwright-navigation-final.json` contém os 25/25 após a correção do tablet. `jest-final.json`, `auth.log`/`auth-run.json` e `validation-summary.json` registram os outros checks, sem somar tentativas como se fossem casos distintos.

```powershell
npm.cmd run typecheck
npm.cmd run backend:typecheck
npm.cmd run lint
npm.cmd test -- --silent
$env:EXPO_PUBLIC_MATCHMAKING_API_URL = 'http://127.0.0.1:8090'
npm.cmd run build:web
$env:PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH = "$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
node node_modules/@playwright/test/cli.js test e2e/interface.spec.ts e2e/tournament.spec.ts e2e/stability.spec.ts e2e/motion.spec.ts e2e/phase2-visual.spec.ts e2e/floating-navigation.spec.ts
npm.cmd run backend:test:auth
npm.cmd run test:auth:e2e -- e2e/auth.spec.ts e2e/cloud.spec.ts e2e/invites.spec.ts e2e/realtime.spec.ts
```

Os runners existentes criam suas contas/torneios temporários e uma API temporária em loopback. Não foi executado o runner que reinicia Realtime. A conferência anterior a esses testes aprovou hashes das 17 tabelas, dez migrations aplicadas, zero banco de restauração e os seis serviços já disponíveis. Migrations aplicadas, serviços/volumes e dados preexistentes permanecem fora do escopo de mudança.

### Gate integrado e fechamento

`playwright-integrated-final.json`, `integrated-final.log` e `integrated-final-run.json` registram a matriz completa dos quatro arquivos Auth/cloud/invites/Realtime nas cinco larguras: **80 aprovações**, sem falhas, skips, flaky ou erros globais. A ida a Perfil e volta ao lobby com `source=cloud`, rascunho mantido e zero POST antes de confirmar passou nas cinco larguras. Os demais casos preservam criação local/nuvem, autorização, checkpoints, resultados provisórios/confirmados, replay, revogação e reconexão entre sessões independentes.

Após a saída 0 e a confirmação de ausência de API/preview/runners e de escutas em 8081/8090, foi removido exclusivamente o bucket de rate limit de loopback criado pela prova. A tabela estava vazia na entrada e depois do runner Auth; a guarda exigiu HMAC/IP esperados, única linha identificada e igualdade dos valores sob lock antes do DELETE parametrizado. As duas roles operacionais ociosas preexistentes foram preservadas. `test-rate-cleanup-final.json` e `integrity-final.json` registram a limpeza e a igualdade dos hashes/contagens das 17 tabelas, incluindo **1 torneio, 8 participantes e 7 partidas**. Asserções de acesso, ACLs de tabelas e políticas permaneceram aprovadas, sem aplicação ou reescrita de migrations.

A exportação foi refeita com a URL estável de API local após encerrar os runners. `export-verification.json` registra a inspeção de 24 arquivos, sem credenciais privadas do operador, chave privada ou pepper. Os mesmos seis serviços Docker permaneceram disponíveis com publicações em loopback; nenhum container foi iniciado, parado ou reiniciado nesta fase. Não restaram os processos temporários da prova.

## Inventário

| Responsabilidade | Arquivos |
| --- | --- |
| Integração persistente | `app/_layout.tsx`, `src/components/Shell.tsx` |
| Estrutura, destinos, indicador e itens | `src/components/navigation/{NavigationFrame,FloatingNavigation,destinations}` |
| Geometria e edição | `src/theme/tokens.ts`, `src/hooks/useKeyboardVisible.ts` |
| Componente/compatibilidade | `tests/components/{navigation,floating-navigation}.test.tsx`, `tests/setup.ts` |
| Navegador | `e2e/floating-navigation.spec.ts`, `e2e/cloud.spec.ts`, espera adicional em `e2e/phase2-visual.spec.ts` |
| Continuidade | Este documento, `README.md`, `docs/design-decisions.md` |

Logo, fontes, dependências/lockfile, Metro/Worklets, motor de torneios, Auth/sincronização e migrations não foram modificados. `src/theme/motion.ts` é reutilizado sem mudança.

## Commits e continuidade

- `789b1a3` — `feat(ui): add persistent floating navigation and safe content clearance`.
- `9a93f1d` — `test(ui): cover floating navigation across five web viewports`.
- README, decisões e este relatório integram `docs: record phase three navigation and web validation`.

Estado no fechamento de 10/12: branch `feat/floating-navigation-phase3`, com `main` em `0dcacb2`, sem merge/push naquela sessão. Na entrada de 11/12, ambas já apontavam para `5d09889`, conforme a nova auditoria acima. A retomada continua na branch existente e verifica o worktree após seu novo commit documental. Evidências e scripts operacionais permanecem ignorados pelo Git.

Pendências de homologação mantidas: teclado físico/virtual e safe area em aparelhos reais, Safari/Firefox, leitor de tela e runtime Android/iOS. Não equivalem aos testes controlados de navegador/eventos nativos. Próxima etapa recomendada: revisar visualmente esta branch e planejar a Fase 4 de marca/momentos de competição descrita em `stage-6a4-product-evolution.md`, com pesquisa e escopo próprios. Intro, animação de início e celebração cinematográfica continuam sem implementação nesta fase. Nenhuma publicação ou merge automático é necessário para revisar esta branch.
