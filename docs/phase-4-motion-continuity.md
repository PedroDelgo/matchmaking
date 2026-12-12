# Fase 4 — Motion System & Animated Brand Experience

Início: 11/12/2026. Escopo: navegador local, com prioridade em 390 px e matriz em 320/375/390/768/1440. Sem push, merge, deploy, builds nativos ou testes físicos.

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
