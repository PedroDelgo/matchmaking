# Fase 4 — Motion System & Animated Brand Experience

Início: 11/12/2026. Escopo: navegador local, com prioridade em 390 px e matriz em 320/375/390/768/1440. Sem push, merge, deploy, builds nativos ou testes físicos.

> Fechamento de 12/12/2026: incrementos **4.0–4.6 concluídos no escopo web local**. Matrizes **145/145 locais** e **80/80 integradas** aprovadas; revisão gráfica posterior validada em **15/15** casos e **267 Jest**. Dados e permissões preservados. Resultados, tentativas anteriores, vídeos e limites estão no fechamento 4.6 abaixo.

## 4.0 — Auditoria e referência travada

Entrada: `feat/floating-navigation-phase3`, HEAD `5a52501`, worktree limpo. Os 15 commits recentes, branches, README e continuidades das Fases 2/3 foram conferidos. A Fase 3 está concluída no escopo web local; os commits `789b1a3`, `9a93f1d`, `5d09889`, `2e8e1f0` e `5a52501` permanecem preservados. A branch nova `feat/motion-system-phase4` parte desse HEAD, sem regressar à main `5d09889`.

| Área | Estado encontrado | Incremento previsto |
| --- | --- | --- |
| Floating Navigation | Implementada e validada na Fase 3 | Preservar e regredir |
| Motion System | Tokens, Motion, reduced motion e timeline finita existentes | 4.1: consolidar papéis e reutilização |
| Intro MATCH + MAKING | Não iniciada | 4.2: sessão, composição e revelação da logo |
| Início do campeonato | MatchReveal com dados reais, fases e cleanup; visual anterior | 4.3: formação dos pares e ausência de pular |
| Vitória de confronto | Provisório/confirmado separados; sucesso estático | 4.4: feedback sem alterar sincronização |
| Campeão | ChampionReveal, estatísticas reais e controle de repetição existentes | 4.5: linguagem gráfica e apresentação |
| Evidências de motion da Fase 4 | Não iniciadas | Gravar e validar a cada incremento |

Inspecionados Shell, NavigationFrame/FloatingNavigation, layout raiz, tokens, motion, useMotionPreference, useCompetitionSequence, MatchReveal, ChampionReveal, MatchScreen/ChampionScreen, testes e `metro.config.js`. O hook de sequência separa apresentação e negócio, guarda uma única conclusão e limpa o timer. Início depende do checkpoint confirmado; resultados provisórios vêm exclusivamente de `source.preview`. Não alterar contratos, autorização, motor, banco ou a correção de Worklets.

A logo original `assets/brand/logo.png` foi inspecionada. Refero consultado nesta sessão retornou `NO_SUBSCRIPTION`; nenhum catálogo novo foi inspecionado. Referência principal: marca e componentes existentes, briefing e guias locais Refero de motion/craft/revisão visual. Não serão geradas imagens nem substituída a logo.

| Decisão | Fonte / papel |
| --- | --- |
| MATCH branco sobre laranja; MAKING branco sobre preto | Regra obrigatória do pedido; não reutilizar as cores da logo para essas superfícies |
| Aproximação horizontal e encontro diagonal | Briefing + geometria da logo; transformação e escala controladas |
| Logo oficial no desfecho | Asset existente, cores preservadas |
| Interface e providers preparados sob a intro | Preservar Auth, deep links e navegação; intro não redireciona |
| Timelines finitas, sem pular, redução de movimento imediata | Pedido + lifecycle existente; sem loops ou bloqueios indefinidos |
| Apresentações alimentadas por snapshots reais | Arquitetura existente; nenhum comando/fetch por etapa visual |

Referência travada: sistema esportivo atual, Barlow/Inter, grafite/preto, diagonais e laranja em energia/seleção. Rejeitar blur, flashes, monogramas novos, partículas como único efeito e animação de tela inteira a cada confronto.

Os números da Fase 3 são históricos para esta entrega. As provas novas de cada incremento serão registradas abaixo. `.artifacts/phase4-motion/` está ignorado pela regra existente; vídeos, capturas, logs e dados privados não devem ser versionados.

Próximo passo exato: **4.1**, acrescentar tokens/timeline de marca e primitivas de animação reutilizáveis, validar lifecycle existente e criar commit antes de iniciar a intro.

## 4.1 — Motion System

Acrescentados `motion.brand`, `brandSequence` (3.000 ms), `motion.stagger`, papéis de feedback de vencedor/progressão/placar e `sequenceDuration`. O alias de stagger do design system agora aponta para o token de motion, mantendo seu valor. `useMotionProgress` centraliza transição finita, delay, redução de movimento e cancelamento antes de atualizar/desmontar; não controla negócio ou rota. Timelines e hook de lifecycle existentes foram preservados.

Validação nova: TypeScript e ESLint aprovados; **9/9 Jest em duas suítes** de sequência/lifecycle e criação. Evidências: `4-1-{typecheck,lint,jest}.log` e `4-1-jest.json` na pasta ignorada. Nenhuma apresentação visual nova é ativada neste incremento; gravação pertence à intro seguinte.

Próximo passo exato: **4.2**, implementar a intro de 3 segundos como overlay sem navegação, com política de sessão, ambas palavras brancas, asset oficial, reduced motion, testes e gravação vertical antes de avançar ao sorteio.

## 4.2 — Intro MATCH + MAKING

Implementada em `BrandIntro`/`BrandExperience`, no layout raiz, sem chamadas de navegação ou alterações de providers. A aplicação prepara Auth, dados e a rota original sob uma camada que impede toque/foco e leitura assistiva do conteúdo coberto; o Stack não é remontado. MATCH branco entra pela esquerda na superfície laranja; MAKING branco entra pela direita sobre preto. O encontro tem compressão discreta e divisão diagonal contínua; a logo oficial aparece com suas cores originais, seguida da transição de opacidade para a interface real. Nenhum botão de pular foi acrescentado.

A política é uma apresentação por aba/sessão web, marcada ao montar em `sessionStorage` (`matchmaking-brand-intro-v1`), incluindo recarga durante a apresentação. Sem storage, vale a sessão em memória do JavaScript; no nativo, o mesmo singleton vale até reiniciar o processo. Trocas de rota, dados e Realtime não repetem a intro. Preferência desconhecida é conservadora; se não responder em 1,5 s, o fallback reduzido conclui estaticamente. A camada não desaparece sobre uma interface ainda não preparada. A splash nativa estática não foi alterada.

`public/index.html` utiliza a customização de template já suportada pela CLI instalada, mantendo `web.output=single`, com fundo preto antes do JavaScript. Não houve alteração de Expo/Metro/Worklets, dependências ou asset da logo.

| Prova nova do incremento | Resultado |
| --- | --- |
| TypeScript, ESLint e export web | Aprovados |
| Jest completo | **255/255**, **38/38 suítes** |
| Intro + navegação, cinco larguras | **50/50**, zero falhas/skips/flaky, exit 0, cerca de 3,1 min |
| Intro nominal / medida | **3.000 ms** / **3.008,7–3.011,7 ms** nas cinco larguras |
| Convite durante a intro | Token válido preservado em memória, URL higienizada pelo fluxo existente, exatamente um GET de preview controlado |
| Recarregar, trocar de abas, reduced motion, storage bloqueado | Aprovados |
| Capturas e vídeo | 15 capturas da intro e gravação vertical 390×844, WebM de 4,48 s |

Os dois problemas da primeira prova focada foram preservados em `4-2-intro-initial*`: faltava publicar explicitamente o valor ARIA de fase na web, e a fixture usava query string de convite, formato corretamente rejeitado pelo fluxo existente. A fixture passou a usar token válido no fragmento, comprovando preservação da credencial e higienização da URL, sem enfraquecer a segurança. A prova focada seguinte passou 5/5. A primeira compilação também identificou APIs/tipos de View/StyleSheet incompatíveis com o React Native instalado; foram substituídos pelas APIs atuais. A revisão visual corrigiu um degrau retangular na divisão dos fundos; a matriz final usa a diagonal contínua.

Evidências ignoradas: `4-2-jest-full.json`, logs `4-2-{typecheck-validated,lint-validated,build-validated}`, `4-2-intro-final.{json,log}`, `4-2-intro-final-run.json` e `4-2-summary.json`. Vídeo: **`.artifacts/phase4-motion/intro-390.webm`**. Capturas: `.artifacts/phase4-motion/screenshots/intro/{320,375,390,768,1440}/{impact,official-logo,application}.png`. Os vídeos originais por caso permanecem nos diretórios do Playwright. Capturas da navegação foram renovadas pela mesma matriz e copiadas para `screenshots/navigation/` nesta pasta.

Gravação e imagens foram inspecionadas: entrada horizontal, palavras completas no encontro, diagonal, cores, logo e fade para a Home. Video Understanding confirmou vídeo sem faixa de áudio; não foi adicionado som. A amostragem de main thread registrou zero long tasks durante as janelas observadas e gaps máximos de frames entre 83,2 e 133,4 ms, sob gravação e screenshots. Isso não constitui garantia de FPS, fluidez em aparelho ou ausência de custo de bootstrap. Não se declara 60 FPS.

Inventário do incremento: `app/_layout.tsx`, `public/index.html`, `src/components/BrandIntro.tsx`, `src/features/brand/session.ts`, `tests/components/brand-intro.test.tsx`, `e2e/brand-intro.spec.ts`, README e este documento. Abertura de campeonato, feedback de vencedor e celebração permanecem nas versões anteriores até seus próprios incrementos.

Próximo passo exato: **4.3**, reformular MatchReveal com cards persistentes que se aproximam nos pares reais, conectores progressivos e preparação/desenvolvimento/impacto em 3,8–4,4 s; retirar os controles de pular e adaptar seus testes para conclusão automática/cancelamento, preservando todos os cenários. A homologação de intro autenticada e o gate real integrado pertencem a 4.6; os resultados históricos não serão usados como prova da nova implementação.

## 4.3 — Abertura do campeonato

`MatchReveal` agora mantém os participantes montados desde a preparação até os confrontos definidos. A entrada tem stagger; os rivais se aproximam, as superfícies aparecem por confronto e os conectores crescem progressivamente. O snapshot confirmado é congelado durante a apresentação, sem novo sorteio, comandos, gravações ou cálculos competitivos. A prova de rerender fornece participantes renomeados e partidas reordenadas: a abertura conserva o snapshot de entrada e não reinicia.

As fases têm 550 ms de preparação, 1.050 ms de formação, revelação de 1.800/2.050/2.400 ms e 400 ms de permanência: **3.800/4.050/4.400 ms** para 4/8/16 participantes. A conclusão abre o chaveamento automaticamente. Foram retirados os botões de pular e de conclusão manual; voltar pelo sistema continua encerrando a apresentação uma única vez, e perder foco remove o modal sem navegação tardia. Reduced motion conserva o fluxo imediato existente. Não houve alteração no checkpoint, motor, contratos ou persistência.

Em 16 participantes, mobile usa dois jogadores empilhados em cada card, com trilho vertical; tablet/desktop usam rivais lado a lado. A revisão visual corrigiu nomes partidos no meio das palavras, espaço vertical insuficiente e um conector que assumia a altura horizontal. Safe area e rolagem interna permitem acomodar texto ampliado; labels assistivos conservam nomes completos.

A gravação encontrou um intervalo vazio entre o modal e o carregamento inicial do chaveamento. `LobbyScreen` agora chama a API existente `router.prefetch` depois do checkpoint confirmado e antes da apresentação. A rota fica preparada sem substituir a localização; sua retenção de dados continua ligada ao foco. O vídeo seguinte mostrou a passagem direta para o conteúdo pronto. O teste de blur verifica uma preparação e nenhuma navegação antecipada, além da preservação do resultado salvo. Um mock próprio desse teste ainda não expunha `prefetch`; a execução intermediária registrou 254 aprovações e uma falha, preservada em `4-3-jest-prefetch.*`. O mock foi completado, sem remover ou enfraquecer asserções, e o Jest completo voltou a **255/255 em 38 suítes**.

Validações novas: TypeScript, lint sem avisos, export web, **255 Jest**, recorte de sequência/lifecycle **21/21**, prova reforçada de snapshot **9/9** e matriz de motion/campeonato **40/40** em cinco larguras, sem falhas/skips/flaky. Depois da revisão dos cards, dois recortes de 16 participantes passaram **5/5** cada. Depois da preparação de rota, o recorte completo em 390 px passou **6/6** e o recorte final de abertura/saída nas cinco larguras passou **25/25**, zero falhas/skips/flaky, em 3,8 min. A inspeção posterior de 320 px encontrou quebra indevida da segunda coluna, mesmo com os testes aprovados. A largura foi ajustada de 48,5% para 48%, e a suíte passou a exigir que os dois primeiros cards fiquem na mesma linha. Esse fechamento passou **5/5** nas cinco larguras; as novas capturas mostram os oito confrontos em duas colunas também em 320 px. TypeScript, lint e **10/10 Jest** de reveal/foco passaram sobre esse último ajuste. Essas execuções são relatadas separadamente, sem somar tentativas ou usar números da Fase 3 como prova atual.

| Capacidade | Duração nominal | Medida nas cinco larguras | Medida em 390 px |
| --- | --- | --- | --- |
| 4 | 3.800 ms | 3.808,1–3.823,9 ms | 3.808,1 ms |
| 8 | 4.050 ms | 4.056,6–4.078,8 ms | 4.064,2 ms |
| 16 | 4.400 ms | 4.414,0–4.428,8 ms | 4.419,6 ms |

Evidências ignoradas: `4-3-web-final.*` (40), `4-3-web-validated.*` (25), `4-3-grid-final.*` (5), `4-3-jest-final.json` (255), `4-3-jest-commit.json` (10), logs de qualidade/export e `4-3-summary-final.json`. As tentativas e revisões anteriores permanecem preservadas. Há 15 capturas em `screenshots/opening/{320,375,390,768,1440}/pairs-{4,8,16}.png`. Foram inspecionadas as cinco larguras, e o vídeo vertical final foi revisado quanto a entrada, formação, conectores, permanência e passagem para a interface pronta. Vídeos: **`opening-390.webm`**, `opening-{4,8,16}-390.webm`, dentro de `.artifacts/phase4-motion/`. O vídeo principal de 390×844 tem 9,24 s, incluindo intro/bootstrap e a abertura de 4,42 s; não tem áudio.

A amostragem das 15 execuções consolidadas registrou cinco long tasks e gap máximo de frame de 97 ms, sob gravação e screenshots. Esses dados são diagnóstico de navegador, não homologação de aparelho nem garantia de 60 FPS. A regressão real de Auth/convites/Realtime e a revisão de todas as novas apresentações permanecem no gate 4.6.

Inventário: `src/components/MatchReveal.tsx`, `src/theme/motion.ts`, `src/screens/LobbyScreen.tsx`, testes de sequência/reveal/foco, mock compartilhado do Router, `e2e/motion.spec.ts`, `e2e/tournament.spec.ts`, helper de telemetria, README e este documento. A lógica de campeão continua anterior e não é considerada implementação de 4.5.

Incremento **4.3 concluído e validado no escopo web descrito**. Próximo passo exato: **4.4**, feedback breve de vencedor e progressão a partir do snapshot oficial, sem celebrar preview, repetir por API/Realtime ou redirecionar após perder foco. A final continuará indo diretamente para a celebração própria do campeão; não será inserido atraso artificial no comando confirmado.

## 4.4 — Vitória de confronto

`MatchWinnerFeedback` apresenta vencedor, placar confirmado e próxima rodada reais em um card grafite/laranja. O destaque cresce discretamente até 1,015 e volta a 1; o trilho de avanço preenche na segunda etapa. A sequência `matchWinnerSequence` dura **980 ms** (460 + 520), sem modal, bloqueio de ação, chamada HTTP ou callback de navegação. Placar extenso usa tipografia menor. A final preserva o redirecionamento confirmado existente para sua própria celebração, sem aguardar esse feedback.

`useConfirmedMatchMotion` observa somente a fingerprint oficial da partida (identidade, vencedor e placar), independente de revisão global ou da origem API/Realtime. Resultado preexistente e retorno de foco são estáticos. Confirmar ou corrigir enquanto a tela está focada cria um evento finito; entregas idênticas não reiniciam, e A → B → A continua aceitando correções reais. Preview/edição suprimem o feedback, invalidação o remove, e blur/unmount cancelam a sequência. O evento é ajustado antes de renderizar quando seus inputs mudam; não depende de um efeito que provoque renders em cascata. O callback de foco é estável e usa a última fingerprint confirmada por ref.

Os testes de integração controlada cobrem organizador e espectador recebendo confirmação, replay idêntico, correção e invalidação, sem enviar comando por etapa visual. Os cenários anteriores continuam verificando rollback com valores preservados, ausência de sucesso/campeão no preview e confirmação tardia sem redirecionamento. Nenhum contrato, cálculo otimista, comando ou regra do torneio foi alterado.

| Prova nova | Resultado |
| --- | --- |
| TypeScript, lint e export web | Aprovados |
| Jest completo | **261/261**, **39/39 suítes** |
| Recorte de lifecycle e integração controlada | **14/14** |
| Web normal/reduzido, cinco larguras | **10/10**, zero falhas/skips/flaky, cerca de 1,3 min |
| Duração nominal / medida | **980 ms** / **985,0–997,6 ms**; em 390 px **994,8 ms** |
| Correção e revisita | Novo vencedor confirmado; recarga estática, IDs/participantes/ordem preservados |

A primeira compilação apontou inferência desconhecida nas props do novo `renderHook`; os tipos foram explicitados. O lint identificou atualização síncrona de estado em efeito; a observação passou ao ajuste condicional antes do commit de render. O primeiro Jest completo teve **260 aprovações e uma falha** porque um mock antigo de `useReducedMotion` não exportava `useMotionPreference`; o mock foi completado e os 261 passaram, preservando as asserções. Logs das tentativas permanecem separados das provas finais.

Evidências ignoradas: `4-4-jest-validated.json`, `4-4-jest-expanded.json`, `4-4-winner-final.{json,log}`, `4-4-winner-final-run.json`, logs de qualidade/export e `4-4-summary.json`. Dez capturas em `screenshots/winner/{320,375,390,768,1440}/{confirmed,reduced}.png`. Vídeo **`.artifacts/phase4-motion/winner-390.webm`**, 390×844, 10,44 s, sem áudio, inclui confirmação, feedback de aproximadamente 1 s, correção e recarga. Capturas das cinco larguras e a gravação foram inspecionadas, incluindo o preenchimento do trilho e a permanência das ações. A amostra não registrou long tasks; gaps máximos de frames de 123,3–172,3 ms sob gravação/scroll/screenshots não permitem afirmar 60 FPS.

Inventário: `src/components/MatchWinnerFeedback.tsx`, `src/hooks/useConfirmedMatchMotion.ts`, `src/screens/MatchScreen.tsx`, `src/theme/motion.ts`, `tests/components/confirmed-match-motion.test.tsx`, `realtime-interface.test.tsx`, mock em `competition-progress.test.tsx`, `e2e/match-winner.spec.ts`, README e esta continuidade.

Incremento **4.4 concluído e validado no escopo descrito**. Próximo passo exato: **4.5**, compor a celebração do campeão com diagonais/linhas da marca, revelação tipográfica e estatísticas/caminho reais progressivos em 4–6 s, sem pular; impedir repetição por revisita, preservar correções e validar vídeo vertical antes do gate integrado 4.6.

## 4.5 — Celebração do campeão

Execução de 11–12/12/2026. `ChampionReveal` combina planos diagonais grafite/laranja, seis linhas de velocidade finitas, tipografia branca, nome real, troféu e 24 partículas controladas. A sequência tem **4.800 ms**: preparação 600, revelação 600, troféu 600, celebração 1.800 e estatísticas 1.200. Vitórias, pontos, aproveitamento, placar da final e caminho até o título vêm exclusivamente do snapshot oficial. Cada confronto do caminho apresenta rodada, adversário e placar orientado ao campeão, sem inventar métricas. As ações existentes permanecem disponíveis durante a apresentação; não há botão de pular.

`PresentationReadyContext` coordena a celebração com a intro: a rota pode montar sob a marca sem consumir seu histórico. O início exige preferência conhecida, intro encerrada e foco. A confirmação da final prepara a rota do campeão por `router.prefetch`, sem navegar ou enviar comando adicional. Blur/unmount cancelam a sequência e a reivindicação pendente; uma resposta tardia continua respeitando a proteção de foco já existente.

`presentationHistory` guarda as últimas **32 assinaturas de finais por escopo** local ou API/usuário, em memória e `sessionStorage`. Revisita, remount, recarga e mudanças de preferência mantêm o resultado estático. Correção confirmada com outra assinatura pode celebrar uma vez; invalidação remove a apresentação junto com o campeão oficial. O primeiro encontro com uma conclusão histórica ainda não vista nessa aba pode celebrar uma vez. Após expulsão do limite de 32, uma assinatura antiga pode voltar a ser apresentada. Storage indisponível usa memória do processo; não há persistência nova no banco ou no estado competitivo.

A leitura feita no mount não é usada como autorização definitiva: uma reivindicação após commit consulta o histórico compartilhado atual, somente quando a apresentação está pronta. O teste monta duas rotas antes de liberar a intro e exige uma única celebração. Isso evita repetição por pré-carregamento concorrente. A reivindicação é cancelável e não usa timer artificial. O lint inicialmente rejeitou atualização síncrona em efeito; a reivindicação passou à microtask cancelável, e lint/Jest voltaram a passar.

Novas provas: TypeScript, ESLint e export web aprovados; **267/267 Jest em 40/40 suítes**, incluindo histórico limitado, storage bloqueado, escopos isolados, coordenação com a intro, duas rotas pré-montadas, revisão/correção e cleanup. A matriz de campeão/revisita/saída/compartilhamento passou **15/15** nas cinco larguras. Na tentativa anterior, **11 passaram e quatro falharam** porque o polling com backoff da fixture pulava a fase de impacto da intro, de 400 ms; a mesma asserção passou a observar cada frame, também no teste próprio da intro. Os relatórios originais permanecem preservados.

A inspeção visual posterior encontrou “Aproveitamento” quebrado em 320 px. A distribuição passou a ser vertical nessa largura; a nova asserção de uma linha também identificou falta de espaço em 375 px (**14/15** na execução `4-5-champion-commit`). A métrica longa recebeu espaço proporcional nas larguras intermediárias, preservando a fonte e a palavra completa. A prova desse último ajuste e as medições finais são registradas abaixo antes do fechamento.

Os recortes de layout e alinhamento passaram **5/5 cada**, zero falhas/skips/flaky. A segunda prova exige também que as métricas verticais fiquem centralizadas em 320 px; a imagem final foi inspecionada. Medida final: **4.802,0–4.813,4 ms**, com **4.807,6 ms em 390 px**, zero long tasks na amostra e gaps máximos de 127,8–188,9 ms sob gravação/scroll/screenshots. Não se declara 60 FPS nem homologação física.

Evidências ignoradas: `4-5-jest-commit.json` (267), `4-5-champion-validated.*` (15), `4-5-champion-commit.*` (14/15 preservados), `4-5-layout-final.*` (5), `4-5-alignment-final.*` (5), `4-5-alignment-summary.json` e logs de qualidade/export. Quinze capturas em `screenshots/champion/{320,375,390,768,1440}/{reveal,statistics,path}.png`; as cinco larguras foram inspecionadas. Vídeo **`.artifacts/phase4-motion/champion-390.webm`**, 390×844, 10,84 s incluindo intro e reload de revisão, sem áudio. A gravação foi revista com Video Understanding: antecipação, tipografia, troféu, linhas, partículas, estatísticas e permanência das ações. Os vídeos originais e a primeira revisão permanecem preservados.

Inventário: `ChampionGraphics`, `ChampionReveal`, `BrandIntro`, `ChampionScreen`, prefetch em `MatchScreen`, tokens de motion, `PresentationContext`, `presentationHistory`, testes de campeão/histórico e ajustes de isolamento dos testes anteriores; `champion-motion.spec.ts`, polling da intro, helper de telemetria, README e esta continuidade. Nenhuma dependência, logo, regra competitiva, migration ou contrato foi alterado.

Incremento **4.5 concluído e validado no escopo web descrito**. Próximo passo exato: **4.6**, repetir a regressão completa local e os runners reais de PostgreSQL/Auth/cloud/convites/Realtime; reforçar intro com Auth restaurada e motion normal na nuvem, comparar integridade das 17 tabelas e registrar a exportação final com API local estável. A Fase 4 ainda depende desse gate, sem aproveitar os resultados históricos como validação atual.

## 4.6 — Regressão e homologação web

Execução de 12/12/2026, código das apresentações em `b0c10a9`. O Docker Engine estava desligado. Foi aberto o Docker Desktop já instalado, em segundo plano; os seis containers existentes retornaram saudáveis. Não foram executados start/stop/reset/restart da stack pela CLI nem alterados configurações, volumes, rede ou firewall. Engine **29.9.2**, publicações somente em loopback, Auth saudável e banco `127.0.0.1:54322/postgres`. A API manual em 8090 estava desligada; os runners usam sua própria API temporária em loopback.

`preflight.json` registra identidade da instância, hashes dos dez arquivos SQL e histórico correspondente, sem migrations pendentes. Não foi aplicada ou reescrita nenhuma migration no banco persistente. Foram obtidos em transação read-only os hashes/contagens das 17 tabelas, ACLs de tabelas/colunas, RLS e políticas. Entrada competitiva **1 torneio / 8 participantes / 7 partidas**. O backup da Fase 2 não foi tocado. As duas roles operacionais ociosas preexistentes permanecem preservadas.

Provas novas já aprovadas: **54/54 PostgreSQL** em banco descartável mais upgrade legado/identidade/replay, **15/15 Auth/convites reais**, **6/6 unitários backend**, **267/267 Jest em 40/40 suítes**, TypeScript app/backend e lint. Depois de Auth e depois da prova focada de nuvem, os hashes das 17 tabelas e o histórico de migrations permaneceram iguais à entrada. As guardas de limpeza confirmaram ausência de API/sessões operacionais e zero buckets de rate limit nessas duas conferências; não houve registro preexistente removido.

O cenário de quatro participantes na nuvem agora cobre motion normal e Auth restaurada durante a intro. A fixture remove somente o marcador visual de sessão, preserva o login real e exige o mesmo e-mail após reload. Confere abertura completa, HTTP 200 para cada resultado, feedback oficial encerrado, campeão estático após a celebração e ausência de replay na recarga. Mantém a contagem de exatamente um checkpoint e três comandos de resultado; 8/16 continuam cobrindo reduced motion. A prova focada em 390 px passou **1/1**. A primeira seleção com filtro ancorado não encontrou testes; essa tentativa está preservada em `4-6-cloud-motion-check.*`, separada da aprovação em `4-6-cloud-motion-validated.*`.

As capturas de estatísticas passaram a esperar a opacidade final da última métrica, para registrar conteúdo completamente revelado. As primeiras matrizes completas usam o código de apresentação de `b0c10a9`. A correção visual posterior e sua revalidação são registradas no fechamento abaixo, separadas dessas matrizes.

A primeira matriz integrada terminou com **65 aprovações e 15 falhas**, sem skips/flaky, em 17,4 min (`4-6-integrated-final.*`). As 15 falhas eram os cenários Realtime 4/8/16 nas cinco larguras: o seletor global do texto “3 × 1” passou a encontrar tanto o placar existente quanto o novo feedback. Os snapshots mostram o resultado confirmado recebido; não houve falha de entrega nesse ponto. A asserção agora identifica o card `match-winner-feedback`, exige o placar exato, uma única instância e “RESULTADO CONFIRMADO”. Nenhum cenário foi removido. A prova Realtime completa em 390 px passou **1/1** em 18,8 s, incluindo correção do campeão e invalidação da final entre sessões independentes (`4-6-realtime-check.*`). Os hashes das 17 tabelas voltaram a coincidir após cada execução. Somente o bucket IP criado pelas próprias provas foi removido por guarda estrita; as roles ociosas existentes foram preservadas.

A nova matriz integrada usa `4-6-integrated-validated.*`; a matriz local completa usa `4-6-local-final.*`. Ambas têm um worker por runner, contextos de navegador isolados e compartilham somente o preview de leitura e a exportação congelada. A matriz local opera fixtures de navegador e não escreve no banco da integrada. Seu wrapper compara SHA-256 da exportação antes/depois; não há rebuild enquanto as provas estão ativas. Essa execução concorrente deve ser considerada ao interpretar a telemetria; as medições individuais dos incrementos permanecem separadas.

### Fechamento do gate — 12/12/2026

| Verificação nova | Resultado |
| --- | --- |
| Matriz integrada Auth/cloud/convites/Realtime, cinco larguras | **80/80**, zero falhas/skips/flaky; 18,2 min |
| Matriz local completa, nove arquivos, cinco larguras | **145/145**, zero falhas/skips/flaky; 15,4 min; exportação idêntica antes/depois |
| PostgreSQL descartável | **54/54** mais upgrade legado, identidade e replay |
| Auth/convites reais | **15/15**, sem falhas/skips |
| Backend unitário | **6/6**, sem falhas/skips |
| Jest após a última revisão gráfica | **267/267**, **40/40 suítes**, zero pendentes |
| TypeScript app/backend e ESLint | Aprovados; app/lint repetidos após a revisão gráfica |
| Revisão final de campeão/saída/revisita/compartilhamento | **15/15**, zero falhas/skips/flaky; 2,6 min, exportação idêntica antes/depois |
| Integridade final | Hashes/contagens iguais nas **17 tabelas**; **1 torneio / 8 participantes / 7 partidas** |
| Segurança e schema | Asserções SQL aprovadas; RLS, ACLs de tabelas/colunas e políticas iguais; dez migrations e arquivos SQL preservados |
| Exportação final | API estável `http://127.0.0.1:8090`, Auth pública configurada; 24 arquivos de texto inspecionados, sem credenciais privadas |

Depois das matrizes completas, a inspeção de 320 px encontrou partículas que permaneciam alinhadas na posição terminal da queda, visíveis ao rolar para as estatísticas. A única alteração posterior de apresentação foi a opacidade terminal de `Confetti`: usa a posição já animada para desaparecer nos últimos 180 px, mantendo os 24 elementos, dois shared values por partícula e o mesmo cleanup. Não acrescenta timer, estado de negócio ou requisição. O novo caso exige opacidade zero da primeira partícula concluída enquanto as estatísticas estão visíveis. TypeScript, lint, os **267 Jest** e os **15 casos finais** passaram sobre esse ajuste e a exportação com API estável. A imagem de 320 px e o vídeo de 390 px foram novamente inspecionados. As matrizes completas e esse recorte posterior permanecem como execuções distintas no relatório.

| Sequência | Nominal (ms) | Medida nas cinco larguras (ms) | 390 px (ms) |
| --- | --- | --- | --- |
| Intro | 3.000 | 3.005,5–3.010,6 | 3.007,0 |
| Abertura com 4 participantes | 3.800 | 3.810,1–3.819,8 | 3.810,8 |
| Abertura com 8 participantes | 4.050 | 4.060,2–4.064,9 | 4.060,2 |
| Abertura com 16 participantes | 4.400 | 4.405,5–4.419,1 | 4.405,5 |
| Vitória de confronto | 980 | 986,2–989,5 | 987,3 |
| Campeão, após revisão final | 4.800 | 4.804,4–4.813,7 | 4.813,7 |

A estratégia permanece em transformações/opacidade, timelines finitas, stagger e elementos limitados, sem atualizar React por frame, recalcular o chaveamento por etapa ou disparar HTTP por animação. As seis séries da matriz local (cinco amostras por série) e o recorte final de campeão estão separados em `validation-summary.json`. A amostragem completa registrou duas long tasks na abertura de 16 participantes e gap máximo de 238,7 ms; o recorte final de campeão registrou zero long tasks e gap máximo de 216,7 ms. Automação, gravação, scroll, screenshots e carga concorrente afetam esses números. **Não se declara 60 FPS ou homologação de aparelho.**

Foram consolidadas **185 capturas** em `.artifacts/phase4-motion/screenshots/`: 15 de intro, 15 de abertura, 10 de vencedor, 15 de campeão, 60 de navegação e 70 da regressão visual local. As capturas locais/navegação anteriores à matriz foram preservadas em `before-final-local-evidence/`. A revisão final inspecionou representantes de todas as larguras: métricas em 320, nomes em 375, Home e campeão em 390, campeão em 768 e ranking em 1440 px. As capturas dos incrementos também foram revisadas conforme seus registros.

Vídeos verticais finais, na pasta ignorada `.artifacts/phase4-motion/`:

| Arquivo | Conteúdo / duração do vídeo |
| --- | --- |
| `intro-390.webm` | Intro, logo e entrada na aplicação; 4,48 s |
| `opening-390.webm` | Abertura de 16 participantes e passagem para a chave; 9,24 s |
| `winner-390.webm` | Confirmação, avanço, correção e recarga; 10,44 s |
| `champion-390.webm` | Intro, celebração final revisada, estatísticas e revisita; **10,64 s** |

As quatro gravações foram inspecionadas com Video Understanding, inclusive a versão renovada de campeão. São 390×844, sem áudio; a duração inclui os fluxos de preparação/revisita e difere da duração medida da sequência. Os originais por caso e as revisões anteriores permanecem nos diretórios de evidência.

A conferência final (`integrity-final.json`) ocorreu depois de todos os testes. Somente fixtures próprias foram encerradas. `final-health.json` confirma seis serviços em execução: cinco com healthcheck saudável e PostgREST sem healthcheck configurado; Auth respondeu saudável e os bindings continuam em loopback. Os dois papéis operacionais ociosos foram preservados. O preview web próprio foi encerrado após validar PID/linha de comando; Docker e serviços foram mantidos disponíveis. A API manual permanece desligada. Nenhum reset, restauração, migration ou alteração de grants/políticas foi executado no banco persistente; volumes e firewall foram preservados.

`export-verification.json` confirma o PNG oficial com os mesmos bytes, Barlow Condensed e quatro pesos locais de Inter, URL estável e ausência de credenciais privadas, chave privada de assinatura ou pepper. A exportação final recebe somente a configuração pública necessária, sem carregar dotenv; nenhum arquivo de ambiente do usuário foi alterado. `validation-summary.json` consolida as provas e distingue a primeira matriz com falhas de seletor, a matriz aprovada e a revisão gráfica posterior.

### Inventário e continuidade

São **38 arquivos versionados** desde `5a52501`, incluindo documentação e testes:

| Grupo | Arquivos |
| --- | --- |
| Inicialização | `app/_layout.tsx`, `public/index.html` |
| `src/components/` | `BrandIntro.tsx`, `ChampionGraphics.tsx`, `ChampionReveal.tsx`, `MatchReveal.tsx`, `MatchWinnerFeedback.tsx` |
| `src/features/brand/` | `PresentationContext.ts`, `presentationHistory.ts`, `session.ts` |
| Hooks | `useConfirmedMatchMotion.ts`, `useMotionProgress.ts` |
| Telas | `ChampionScreen.tsx`, `LobbyScreen.tsx`, `MatchScreen.tsx` |
| Tema | `motion.ts`, `tokens.ts` |
| E2E | `brand-intro.spec.ts`, `champion-motion.spec.ts`, `cloud.spec.ts`, `match-winner.spec.ts`, `motion.spec.ts`, `realtime.spec.ts`, `tournament.spec.ts`, `helpers/motion-audit.ts` |
| Testes | `components/brand-intro`, `champion-reveal`, `competition-progress`, `competition-sequence`, `confirmed-match-motion`, `draw-focus`, `match-reveal`, `mobile-motion`, `realtime-interface` (todos `.test.tsx`), `presentation-history.test.ts` e `setup.ts` |
| Documentação | `README.md`, `docs/phase-4-motion-continuity.md` |

Commits da Fase 4: `7899482` (4.0), `e9aaacd` (4.1), `1741114` (4.2), `944d144` (4.3), `5834f77` (4.4), `b0c10a9` (4.5) e o fechamento `test(motion): validate animations across web viewports` (4.6). Cada incremento teve provas e continuidade antes do seguinte. O hash do fechamento e a conferência de worktree estão em `post-commit.json`, gerado após o commit.

**Fase 4 encerrada no escopo web local definido.** Floating Bottom Navigation, rotas, parâmetros locais/de conta, rascunhos, checkpoints, sincronização e dados existentes foram preservados. Branch `feat/motion-system-phase4`; `main` permanece em `5d09889`. Sem push, merge, deploy ou execução nativa. Dependências, Metro/Worklets, logo, fontes, banco e contratos competitivos não foram alterados.

Limites: Chromium local; Safari/Firefox, acessibilidade assistiva integral, Android/iOS e aparelhos físicos continuam homologações separadas. A política limitada de histórico por aba e seu fallback em memória estão descritos em 4.5. O runner que reinicia Realtime não foi usado; reconexão/offline foram validados no navegador. Próximo passo exato: **revisão humana da branch e dos quatro vídeos**, antes de definir uma entrega seguinte. Nenhum incremento 4.x permanece pendente.
