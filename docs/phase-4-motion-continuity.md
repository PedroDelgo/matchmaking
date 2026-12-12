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
