# Matchmaking — evolução 6A.4 a 6A.8

> Continuidade de 08/12/2026: as duas linhagens da 6A.4 foram reconciliadas. A auditoria, o redesign incremental e a validação atual estão em [Fase 2 — recuperação e continuidade](phase-2-visual-continuity.md). Os resultados abaixo são históricos desta linhagem, não uma nova execução do merge.

## Escopo desta entrega

Início em 04/12/2026. Auditoria e Fase 1 (6A.4). Design system/redesign, navegação flutuante, novas animações e homologação física são fases posteriores e não estão concluídos. O brief permite encerrar uma fase estável e preparar a continuação.

Entrada: `main`, com alteração preexistente em `scripts/auth-local.mjs` (`key_ops` da chave local), mantida fora dos commits desta entrega. Sem push. Nenhuma alteração em Docker, firewall, exposição de serviços ou `metro.config.js`. A migration local é aditiva; não há reset ou remoção de torneios existentes.

## Auditoria inicial, realizada antes das alterações

1. **Estado e persistência:** `useAppStore` usa Zustand, motor puro e envelope versionado AsyncStorage/localStorage. O rascunho da criação é persistido. Dados locais e dados da conta são separados.
2. **Criação:** três etapas, validação local e nenhuma chamada HTTP por campo. Ref de submissão e journal idempotente já impedem duplicação. Preservados.
3. **Sala:** adicionar/remover remoto enviava um comando por participante; edição em lote inexistente. A API já tinha lock por torneio, expectedRevision e recibos, mas faltava um checkpoint da lista.
4. **Consultas/cache:** `operation` recebia snapshot completo e mesmo assim iniciava GET da lista e aguardava GET de detalhe após todo POST. Cache é por API/conta, com deduplicação e proteção contra leituras antigas. Recibos recuperados podem conter snapshots antigos e continuam precisando de reconciliação.
5. **Realtime:** canal por torneio focado, referências compartilhadas, leitura antes da assinatura e após SUBSCRIBED para fechar a lacuna, coalescência e backoff. Sem assinatura de lista. Preservar reconexão e revogação.
6. **Consultas administrativas:** accessSequence avançava também em snapshots competitivos; o painel de convites reagia a isso e à transição de status, repetindo consultas de convites/membros. Efeitos iniciais separados também podiam duplicar leituras.
7. **Resultados:** placares locais até revisão; modal ficava aberto aguardando servidor. Faltava prévia imediata e claramente provisória.
8. **Telas:** Home/Torneios → criação → sala → sorteio → chaveamento → resultado → campeão/estatísticas. Convites, importação e Auth são fluxos separados.
9. **Identidade/motion:** tokens em `src/theme/tokens.ts`, motion centralizado em `src/theme/motion.ts`; componentes UI/Shell/tournament reutilizáveis. Reanimated, redução de movimento e sequências com cleanup já existem. Asset oficial: `assets/brand/logo.png`; sem monograma separado. Inter e Barlow Condensed empacotadas. Preservados nesta fase.
10. **Ambiente Android:** sem ADB no PATH ou no SDK padrão deste notebook; nenhum Galaxy/Samsung/Android/ADB presente foi encontrado no inventário PnP. Não há evidência física nova. A correção Worklets permanece intacta.

## Plano e direção travados antes da implementação

Aproveitar respostas confirmadas, criar checkpoint transacional com revisão, projetar feedback provisório separado do cache oficial e testar concorrência/retry antes de avançar para mudanças visuais maiores. Sem nova fila offline ou dependências.

Refero foi consultado: `NO_SUBSCRIPTION`. Conforme o brief, usar o sistema existente. Referência de execução: `references/craft-details.md` da habilidade Refero (rótulos, foco, áreas de toque, erros). Não se estabeleceu uma nova direção de redesign nesta fase.

| Decisão | Fonte | Papel preservado |
| --- | --- | --- |
| Confirmar participantes em lote | Brief e sala atual | CTA explícito e rascunho distinguido do confirmado |
| Salvando/erro inline | Brief e Notice/Text existentes | Feedback acessível sem modal bloqueando espera HTTP |
| Laranja, Barlow e Inter | Tokens oficiais atuais | Identidade existente, sem substituir logo |

## Alterações implementadas na Fase 1

### Cache e respostas

Respostas transacionais incluem watermark de sincronização, horário do servidor e papel autorizado do organizador. Cache de detalhe e resumo é atualizado pontualmente. Comando novo confirmado não refaz automaticamente lista/detalhe. Reutilização detectada dentro do journal durável e servidores sem watermark mantêm a releitura; a importação mantém conferência canônica. Recibos idempotentes preservam seu conteúdo original.

Leituras antigas não substituem revisão/watermark mais novos, e erro tardio de leitura antiga não degrada um snapshot mais recente confirmado. A lista ainda reconcilia ao receber foco e por atualização explícita; as leituras que fecham a lacuna de assinatura continuam existindo.

### Participantes

`confirm_participants` reutiliza `/commands`: payload estrito, no máximo 16 entradas, revisão otimista, lock por torneio, autorização existente, evento e recibo na mesma transação. IDs existentes precisam pertencer à sala; novos IDs são gerados no servidor. Preserva identidade e vínculo de participantes mantidos. Remoção de vaga rebaixa seu acesso para espectador como no fluxo anterior. `start: true` confirma a sala e gera o chaveamento em uma única transação, sem sucesso visual antecipado.

Migration `20261204000800_participant_checkpoints.sql`: adiciona o tipo de evento e concede somente UPDATE(display_name) ao serviço restrito `matchmaking_command`, necessário à edição de apelidos. Clientes `anon`/`authenticated` não ganham escrita e RLS não é relaxada.

Na nuvem, adicionar/editar/remover muda apenas o rascunho visual. Confirmar participantes salva o lote; sortear pode salvar o lote e iniciar atomicamente. Uma revisão concorrente bloqueia a confirmação e preserva o rascunho para revisão explícita. O rascunho ainda não confirmado é de tela, em memória: não é prometida recuperação após encerramento do app. O envelope exato do comando enviado continua durável no journal e pode ser retomado após recarga.

### Resultados e sincronização

O motor existente calcula uma projeção local da partida ao confirmar. O placar e o destaque aparecem imediatamente como **Resultado provisório / Salvando…**. Essa projeção fica na tela da partida; não entra no cache oficial, não avança oficialmente outras telas e não abre celebração de campeão. Confirmação substitui a projeção; erro a remove, preservando os valores digitados e o protocolo de retry. Correção concorrente continua exigindo revisão explícita.

Realtime separa invalidações competitivas e de acesso; painel de convites consulta novamente apenas quando necessário. Snapshot confirmado que já cobre o próprio sinal evita GET redundante agendado. Validação de novo token e leitura de reentrada continuam obrigatórias.

## Mudanças visuais e animações

Nesta fase, apenas os controles de checkpoint/edição e o feedback provisório mudaram, reutilizando os componentes atuais. A revisão visual de 320 px encontrou compressão do nome causada pelas duas ações; abaixo do breakpoint compacto existente (600 px), Editar/Remover passam para uma linha própria. O teste verifica largura/altura útil do primeiro nome, além da ausência de overflow horizontal. Não foi feita nova intro, floating navigation ou celebração; as animações existentes e a redução de movimento foram preservadas. O retorno tardio de uma final não redireciona quem já saiu da tela. Sinais de acesso atrasados continuam atualizando convites/membros, mesmo quando o snapshot do comando já chegou.

## Comparação mensurável de requisições

Fluxo determinístico: lista inicial → criar copa de quatro jogadores → preencher sala → confirmar participantes → sortear → registrar três resultados.

| Variante | POST | GET | Total |
| --- | ---: | ---: | ---: |
| Código inicial: inclusão individual, sem checkpoint | 9 | 19 | 28 |
| Checkpoint explícito e snapshots confirmados | 6 | 1 | 7 |

Redução de 75% nas chamadas HTTP desse harness. Originais em `.artifacts/performance/baseline.json` e `checkpoint.json`, ignorados no Git; teste reproduzível em `tests/performance-requests.test.ts`. A baseline foi executada antes da otimização, em `5066bee` (alteração preexistente do tooling fora do fluxo medido).

Essa medida exclui Auth, navegação, consultas de convites e handshake/reconexão Realtime. Não é medida de FPS, latência no S25 ou uma promessa de 75% para todo uso. Os cenários reais de 4/8/16 jogadores confirmam zero POST durante as edições, um `confirm_participants` para confirmar e sortear, e um POST por resultado. A contagem não inclui a criação do torneio. Cada execução anexa `checkpoint-request-counts` ao resultado Playwright.

## Arquivos por responsabilidade

- API/transação: `backend/src/commands.ts`, `service.ts`, `repository.ts`, `tournaments.ts` e migration 008.
- Domínio e rascunho: `src/features/tournaments/domain/types.ts`, `engine/participants.ts`, `src/hooks/useParticipantDraft.ts`.
- Cache/journal/Realtime: `remote/client.ts`, `journal.ts`, `realtime.ts`.
- UI: `LobbyScreen.tsx`, `MatchScreen.tsx`, `InviteManager.tsx`, `RemoteTournamentNotice.tsx`.
- Testes: `backend/test/cloud.integration.ts`; testes remotos, foco da lista, checkpoints, orçamento de requisições, Realtime e interface; cenários Playwright de nuvem/convites atualizados para o checkpoint.

## Validação

- 219 testes Jest / 34 suítes aprovados na execução completa.
- 5 testes unitários do backend aprovados.
- 50 testes PostgreSQL em banco descartável aprovados, incluindo os novos casos de checkpoint, concorrência, autorização, replay e rollback.
- TypeScript app/backend e lint aprovados. BOMs de novos arquivos corrigidos.
- Export web aprovado; verificação existente não encontrou segredos do operador no bundle.
- Playwright com Auth/API/PostgreSQL/WebSockets reais: primeira matriz de 112 casos terminou com 108 aprovados e quatro falhas de espera/seleção do teste (recuperação desktop/320 px e estabilidade local desktop 8/16). Sem alterar Auth, a recuperação passou a aguardar a tela específica; estabilidade aguarda a saída da sala retida pelo router e resolve o CTA da tela atual. Nenhum teste foi removido ou ignorado.
- Repetição de 15 casos: 13 aprovados, com os dois casos de estabilidade desktop ainda usando a primeira correção insuficiente. Recuperação, nuvem e Realtime passaram em 1440/375/320 px. A correção definitiva de estabilidade foi feita depois dessa execução.
- Validação final após as correções: **12/12 aprovados** (nuvem 4 e estabilidade local 8/16 em 1440, 768, 375 e 320 px). Todos os quatro casos inicialmente falhos tiveram repetição aprovada. A matriz completa não foi repetida em uma única execução após os ajustes.
- Após o ajuste responsivo, os 4 testes da interface de checkpoint, TypeScript app/backend e lint passaram novamente. Screenshots das quatro larguras estão em `.artifacts/stage6a4-evidence/`; as imagens desktop/375/320 px foram inspecionadas visualmente.
- Casos reais de concorrência, resposta perdida e retry durável passaram na matriz: revisão remota bloqueia o rascunho, replay reutiliza commandId, envio offline não produz sucesso falso. Realtime entre sessões independentes, convites/revogação e copas 4/8/16 passaram nas quatro larguras.
- `backend:test:realtime` não foi executado: esse runner inclui parada/reinício de container, incompatível com a restrição desta entrega. A validação de WebSockets/reconexão no navegador não substitui esse cenário de reinício do serviço.
- Export Hermes Android/iOS aprovado em `.artifacts/stage6a4-native/`, com bundles de cerca de 5 MB. Compilação, não APK instalado nem teste de runtime nativo.
- Android físico: **não executado**.

## Commits locais

- `5066bee` — auditoria e plano.
- `4751716` — snapshots confirmados e resumos em cache.
- `262b14d` — checkpoints de participantes com revisão e testes.
- `1d2ba07` — feedback provisório, Realtime e identidade dos rascunhos.
- `534c4a0` — navegação e invalidações de acesso após respostas tardias.
- `0bff1f6` — nomes legíveis e ações em linha própria no mobile.
- `741dfd5` — cenários de checkpoint/retry e prontidão das telas no navegador.
- Fechamento deste relatório e README: commit `docs: concluir validacao e continuidade da fase 6A.4` (inclui este documento).

## Continuidade e pendências

1. Repetir a matriz completa no próximo marco de redesign; manter os testes de Auth/nuvem/multiplayer e as asserções de confirmação do servidor. Viewport mobile não constitui homologação Android.
2. Fase 2: pesquisa visual disponível ou referências oficiais, direção explícita, tokens/componentes e redesign incremental. Não renovar todas as telas simultaneamente.
3. Fase 3: floating navigation, safe area, teclado, contraste, rotas e estado de tela.
4. Fase 4: intro MATCH + MAKING com assets reais, splash nativa separada, sorteio sem botão pular e celebração personalizada; respeitar redução de movimento e confirmação do servidor.
5. Fase 5: conectar S25 autorizado com toolchain disponível; repetir criação, checkpoints, placares, recuperação, multiplayer e medir tráfego/frames no aparelho. Nenhuma validação Android atual foi presumida a partir dos relatórios históricos.

Próximo passo após esta Fase 1: direção visual e design system; manter este documento como ponto de retomada. Não há push ou deploy autorizado nesta entrega.

## Como reproduzir a validação

Com as dependências instaladas e o stack local existente disponível:

```powershell
npm.cmd run typecheck
npm.cmd run backend:typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run backend:test
npm.cmd run backend:test:db:local
npm.cmd test -- --runTestsByPath tests/performance-requests.test.ts
$env:PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
npm.cmd run test:auth:e2e
npx.cmd expo export --platform android --platform ios --output-dir .artifacts/stage6a4-native
npm.cmd run build:web
```

O override usa o Edge já instalado; não exige instalar Chromium. O runner de E2E cria e remove apenas suas contas, torneios e credenciais temporárias, sem apagar torneios reais. Para repetir o recorte final: `node scripts/auth-local.mjs e2e --grep 'participantes: rodadas|4: cria pela UI'`.

Para reproduzir a baseline, usar checkout isolado de `5066bee` com o harness desta entrega e `MATCHMAKING_PERF_BASELINE=1`. O flag sozinho no código otimizado **não** reproduz o comportamento antigo. Não sobrescrever a evidência original com resultados do cliente novo.

## Inventário completo desta entrega

```text
README.md
backend/src/commands.ts
backend/src/repository.ts
backend/src/service.ts
backend/src/tournaments.ts
backend/test/cloud.integration.ts
docs/stage-6a4-product-evolution.md
e2e/auth.spec.ts
e2e/cloud.spec.ts
e2e/invites.spec.ts
e2e/stability.spec.ts
src/components/InviteManager.tsx
src/components/RemoteTournamentNotice.tsx
src/features/tournaments/domain/types.ts
src/features/tournaments/engine/participants.ts
src/features/tournaments/remote/client.ts
src/features/tournaments/remote/journal.ts
src/features/tournaments/remote/realtime.ts
src/hooks/useParticipantDraft.ts
src/screens/LobbyScreen.tsx
src/screens/MatchScreen.tsx
supabase/migrations/20261204000800_participant_checkpoints.sql
tests/components/participant-checkpoint.test.tsx
tests/components/realtime-interface.test.tsx
tests/components/remote-list-focus.test.tsx
tests/performance-requests.test.ts
tests/remote-tournaments.test.ts
tests/tournament-realtime.test.ts
```
