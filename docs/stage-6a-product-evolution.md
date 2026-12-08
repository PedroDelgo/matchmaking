# Evolução de produto — 6A.4 a 6A.8

> Continuidade de 08/12/2026: as duas linhagens da 6A.4 foram reconciliadas. Consulte [Fase 2 — recuperação e continuidade](phase-2-visual-continuity.md) para o estado atual. Os resultados abaixo permanecem como registro histórico desta linhagem.

## Auditoria inicial — 30/11/2026

Base limpa: `118c443`. Este registro acompanha a evolução incremental solicitada. A primeira entrega limita-se à Fase 1 (6A.4); design system, navegação e novas animações só avançam depois das verificações de consistência. Não alterar Metro/Worklets, Docker, firewall, dados existentes ou dependências nesta fase. Commits locais, sem push.

### Diagnóstico antes das mudanças

- **Estado local:** Zustand (`src/store/useAppStore.ts`), envelope persistido v1, validação na hidratação e bloqueio de gravação em falhas. Motor puro compartilhado com o backend. Preservar esse fluxo.
- **Criação:** `CreateScreen` tem três etapas, rascunho persistido localmente e validação local. Só `submit`/retomada envia comando remoto; há trava por ref contra toques repetidos. Não existe autosave HTTP por campo.
- **Nuvem:** `RemoteTournaments` mantém cache em memória por API/conta, journal durável de intenções e command IDs. Comandos são serializados por `busy`; revisão esperada protege concorrência. O store local não recebe snapshots remotos.
- **Excesso confirmado por inspeção:** `operation` faz POST, aceita seu snapshot, solicita a lista inteira e aguarda outro GET de detalhe. Cada inclusão/remoção na sala usa esse caminho. Quatro inclusões produzem quatro comandos, quatro listas e quatro detalhes, antes do tráfego de Realtime/convites.
- **Realtime:** um canal por torneio retido, ref counting, sinais agrupados em 80 ms, GET de autorização antes de assinar e releitura após assinatura para fechar a janela de corrida. Suspende em background e revalida Auth ao retornar. Preservar essas leituras de segurança e reconexão.
- **Ordenação:** detalhe rejeita snapshots com revisão/sequência anteriores e invalida respostas após revogação. Lista tem geração de invalidação. Respostas POST ainda não incluem watermark nem acesso; é necessário adicioná-los para dispensar GET pós-comando com segurança.
- **Participantes:** não existe comando em lote. Sala espera a rede em cada adicionar/remover; não oferece edição de apelido existente. Convites podem admitir jogadores simultaneamente e aumentar a revisão; lote deve exigir a revisão da base e nunca substituir silenciosamente uma lista concorrente.
- **Início:** `draw_bracket` já é uma operação transacional e idempotente; a apresentação só começa após confirmação. Preservar regras do sorteio.
- **Resultados:** placares são estado local até a confirmação; revisão capturada ao editar impede envio sobre uma atualização concorrente. Não há projeção otimista. Campeão/navegação ocorrem após `score` resolver.
- **Backend:** `/commands` usa parser estrito, autorização de proprietário recuperável, `FOR UPDATE` por torneio, revisão, validação do motor, evento e recibo na mesma transação. Participantes vinculados a membros não podem perder identidade sem a correspondente atualização de acesso.
- **Telas:** Home/Torneios → criação → sala → chaveamento → confronto → campeão/estatísticas; conta e convites são fluxos separados. `Shell`, `ui`, `tournament`, `TournamentGrid` são os componentes compartilhados.
- **Identidade/motion:** logo oficial em `assets/brand/logo.png`; não existe monograma separado. Tokens já usam `#FF6A00`, `#191919`, Barlow Condensed/Inter. `theme/motion`, `Motion`, `MatchReveal`, `ChampionReveal` e preferência reduzida já existem. Match Reveal é pulável e Champion Reveal usa partículas; rever em fase própria. Não recriar a marca.
- **Cobertura:** Jest para motor, persistência, HTTP/journal, Realtime e telas; Node/PostgreSQL descartável para autorização, transações, concorrência e recibos; Playwright em quatro larguras. Testes de componentes simulam animações e não medem FPS nativo.
- **Android:** histórico físico e correção Worklets documentados em `stage-6a-android-validation.md`. Sonda desta execução: `adb -d get-state` retornou `no devices found`; não é evidência de regressão. Sem homologação física nesta sessão até haver aparelho disponível.

### Entregas planejadas para Fase 1

1. Medir fluxo controlado criar → adicionar quatro → sortear → registrar três resultados; contar GET/POST na fronteira HTTP, sem incluir Auth, WebSocket ou gestão de convites.
2. Responder aos comandos com watermark transacional e acesso; usar snapshot confirmado para detalhe/resumo. Manter fallback de leitura para receipts legados e todas as reconciliações de acesso/reconexão.
3. Adicionar checkpoint atômico de participantes por deltas, com `expectedRevision`, autorização e idempotência existentes. Rascunho imediato, confirmação explícita e revisão manual em conflito.
4. Projetar resultados em camada separada do snapshot confirmado; mostrar estado provisório, retirar projeção em falhas e celebrar somente após confirmação.
5. Executar regressões e registrar contagens, arquivos, commits, limitações e roteiro de continuação.

## Estado das fases

| Fase | Estado |
| --- | --- |
| 1 / 6A.4 — performance e consistência | Implementada; validação automatizada aprovada, aparelho pendente |
| 2 / 6A.6 — design system e telas | Pendente; pesquisa Refero antes de implementar |
| 3 / 6A.7 — navegação flutuante | Pendente |
| 4 / 6A.5 — intro e momentos competitivos | Pendente |
| 5 / 6A.8 — homologação Android | Pendente; aparelho indisponível na sonda inicial |

## Entrega da Fase 1

### Mudanças e decisões

- **Snapshot confirmado:** criação e comandos devolvem `syncSequence`, `updatedAt` e acesso de organizador autorizado, consultados sob o lock do agregado após o evento e antes do receipt. O próprio POST atualiza cache de detalhe e resumo. Respostas antigas não substituem revisão/sequência recentes; uma lista iniciada antes do comando preserva os resumos atualizados durante a leitura.
- **Compatibilidade:** receipts anteriores sem metadados continuam passando pela releitura autorizada. Importações mantêm sua comparação canônica por GET. Não há migração do journal nem do envelope local.
- **Realtime:** um watermark pode cobrir o sinal do próprio comando antes de terminar o debounce, dispensando esse GET. Leituras obrigatórias de autorização, token e rejoin continuam marcadas separadamente. Sinal superior ao watermark ainda reconcilia.
- **Checkpoint:** `checkpoint_participants` em `/commands` recebe deltas `{ additions: string[], removals: string[], start: boolean }` e `expectedRevision`. Só o proprietário recuperável pode executar. O lote inteiro valida antes de persistir; preserva IDs restantes, aloca IDs remotos novos e rebaixa para espectador os vínculos dos jogadores removidos. Revisão, evento, watermark e receipt pertencem à mesma transação. A migration `20261130000800` apenas permite o novo tipo no CHECK de eventos, sem mudar grants/RLS; foi aplicada na stack **local** para os testes reais.
- **Sala:** incluir/remover responde em estado local, sem HTTP. “Confirmar participantes” salva o lote. Sortear com rascunho salva participantes e chave na mesma transação; sem rascunho usa `draw_bracket`. Conflito conserva o rascunho e exige “Revisar lista atualizada”, sem rebase/reenvio automático. IDs temporários não reutilizam os de participantes importados removidos.
- **Resultados:** uma projeção imutável do motor fica separada de `details`/revisão oficial. Apenas o confronto a apresenta como provisória; chaveamento, estatísticas e campeão consomem dados confirmados. Falha retira a projeção, mantém o último snapshot e mostra erro. Timeout conserva a intenção no journal para repetição explícita; conflito busca a versão recente e exige nova confirmação. Nenhuma celebração definitiva ocorre por causa da projeção.
- **Ciclo de vida:** revogação limpa projeções e invalida respostas antigas, inclusive quando acontece durante a gravação do journal, antes do envio. Respostas de placar/sorteio não redirecionam uma tela que já perdeu foco. Travas síncronas preservam idempotência contra dois toques.

### Medição reproduzível

Fronteira medida: `RemoteTournaments` real, journal real com armazenamento em memória e transporte HTTP controlado. Fluxo: criar 4 vagas → incluir quatro nomes → confirmar → sortear → três resultados até campeão. A prova do backend usa PostgreSQL real separadamente. Não confundir esta contagem com tráfego total do aparelho.

| Fluxo | POST | GET lista | GET detalhe | Total |
| --- | ---: | ---: | ---: | ---: |
| Antes, código da base `118c443` | 9 | 9 | 9 | **27** |
| Depois, confirmar participantes e sortear separadamente | 6 | 0 | 0 | **6** |
| Depois, confirmar participantes já com sorteio | 5 | 0 | 0 | **5** |

Redução comprovada nesse recorte: **77,8%** (27 → 6), ou **81,5%** com início atômico (27 → 5). Quatro inclusões passam de 12 chamadas para um checkpoint; enquanto se edita a lista são zero comandos. O teste fixa os budgets e verifica o campeão confirmado. A medição inicial foi executada antes de alterar o cliente e registrada no commit `36eff2c`.

Repetir: `node node_modules/jest/bin/jest.js --runInBand --runTestsByPath tests/remote-request-budget.test.ts --silent=false`. Auth, assinatura/rejoin, navegação, consultas de convites/membros, CORS e sinais WebSocket ficam **fora** desse budget. Não foram medidos latência, FPS, bateria ou quantidade total de chamadas no S25. A gestão de convites ainda reconcilia suas listas em mudanças do watermark; otimização mais seletiva desse tráfego fica para outra entrega.

### Interface, marca e movimento

Esta fase acrescenta contador “no rascunho”/“confirmados”, checkpoint explícito, ação de revisão em conflito e estados discretos “Salvando…”, “Salvo”, erro/conferência pendente. Os status usam texto e região viva, além da cor. Modais, foco, safe areas, redução de movimento e componentes-base foram preservados.

A logo oficial foi inspecionada: wordmark inclinado MATCH/MAKING com raio na junção, em `assets/brand/logo.png`; não há arquivo separado de MM. Nenhum asset foi substituído. Intro, nova barra flutuante, redesign e novas celebrações **não foram implementados** nesta entrega. O sorteio/celebração existentes permanecem, inclusive suas limitações históricas.

Skill consultada: `refero-design`. Duas pesquisas de estilos (esportivo/contraste) e uma de tela mobile (rascunho/confirmação) retornaram `NO_SUBSCRIPTION`. Aplicado o fallback autorizado no pedido: design system e assets existentes, com guia de craft da skill para formulário, foco e status. Nenhuma referência externa foi apresentada como se tivesse sido inspecionada.

Referência fixada para os controles desta fase: `ui.tsx`, `tokens.ts` e `LobbyScreen` existentes. Preservar papéis do laranja para ação, grafite para contraste, Barlow/Inter, botões com foco e alvos existentes. Não introduzir outra linguagem visual durante a correção de sincronização.

| Decisão de UI | Fonte | Aplicação |
| --- | --- | --- |
| Confirmação explícita da lista | Pedido, checkpoint de negócio | Botão-base existente, sem envio por nome |
| Resultado provisório distinguível | Pedido, servidor como autoridade | Texto de salvamento; sucesso somente após resposta |
| Conflito sem descarte automático | Pedido, revisão otimista existente | Rascunho preservado e ação explícita de revisão |
| Linguagem visual preservada | Tokens/logo oficiais e guia de craft | Sem novos tokens, fontes, assets ou animações nesta fase |

### Verificações executadas

| Verificação | Resultado atual |
| --- | --- |
| Base antes das mudanças | 209 Jest aprovados, incluindo medição inicial |
| TypeScript app/backend e ESLint | Aprovados |
| Jest completo | **222 testes / 34 suítes aprovados** |
| Node backend | **5 aprovados** |
| PostgreSQL descartável + asserts SQL/RLS | **52 aprovados**, oito migrations; inclui checkpoint x convite nas duas ordens reais de lock |
| Auth real, PKCE, recuperação e permissões | **15 aprovados** |
| Scripts mobile/rede | **33 aprovados** |
| Export web com conferência de credenciais | Aprovada no runner E2E |
| Bundles Hermes Android/iOS | Aprovados, `.artifacts/6a4-native/` |
| Playwright Auth/convites/Realtime desktop/mobile | **26 casos selecionados aprovados**: 24 na execução ampla e 2 de falha/conflito na repetição corrigida |
| Playwright local: criar, sortear, concluir, recarregar e corrigir | **4 aprovados**, em 1440/768/375/320 px |
| S25 físico | **Não executado:** ADB count=0 também na sonda fora do sandbox |

Falhas de ambiente foram tratadas sem alterar dependências: o sandbox impediu acesso ao Docker e execução do Hermes, então os mesmos comandos locais autorizados passaram fora dele. A primeira tentativa Playwright não abriu navegador porque procurou Chromium 1255; a repetição usa o Chromium 1254 já instalado via `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`. Não houve instalação, rebuild/reinstalação Android ou mudança de Metro.

Na execução ampla, os dois testes de resposta perdida falharam em `route.fulfill: Route is already handled`: o teste considerava o desaparecimento do botão pendente como conclusão, embora ele também fique oculto durante o envio. Corrigida a interceptação para perder somente a primeira resposta e deixar o replay usar a rede normal; o teste agora espera o campo voltar a ser editável antes de retirar a rota/desligar a rede. Ambos passaram no desktop/mobile depois disso. Não foi mascarada rejeição da API. Total desta seleção: **30 E2E aprovados**; a matriz histórica inteira de 112 não foi reexecutada.

Web final reexportada com API estável `http://127.0.0.1:8090`, substituindo a URL efêmera do runner; bundles Hermes finais também usam essa URL. Os runners encerraram suas APIs temporárias; não foi iniciado Metro persistente nem alterada a stack existente. Os testes de Realtime no navegador cobrem eventos/reconexão, sem reiniciar containers.

Comandos principais usados (PowerShell):

```powershell
npm.cmd run typecheck
npm.cmd run backend:typecheck
npm.cmd run lint
npm.cmd test -- --silent
npm.cmd run backend:test
npm.cmd run backend:test:db:local
npm.cmd run backend:test:auth
npm.cmd run mobile:test
$env:PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH = "$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
npm.cmd run test:auth:e2e -- e2e/cloud.spec.ts e2e/invites.spec.ts e2e/realtime.spec.ts --project=desktop --project=mobile
npm.cmd run test:auth:e2e -- e2e/cloud.spec.ts --grep 'conflito entre clientes' --project=desktop --project=mobile
node node_modules/@playwright/test/cli.js test e2e/tournament.spec.ts --grep 'cria, sorteia'
```

Para os exports finais, definir as duas URLs públicas de loopback somente na sessão, conforme o roteiro Android, e usar `expo export --platform web` e `expo export --platform android --platform ios --output-dir .artifacts/6a4-native`. Não executar `db:start`/`auth:local` para esta repetição se a stack já estiver ativa.

### Arquivos alterados

| Área | Arquivos |
| --- | --- |
| API e metadados | `backend/src/commands.ts`, `service.ts`, `repository.ts`, `tournaments.ts` |
| Migration | `supabase/migrations/20261130000800_participant_checkpoints.sql` |
| Estado e sincronização | `src/features/tournaments/remote/client.ts`, `realtime.ts`, `src/features/tournaments/useTournament.ts`, `useParticipantDraft.ts` |
| Interface funcional | `src/screens/LobbyScreen.tsx`, `MatchScreen.tsx`, `src/components/RemoteTournamentNotice.tsx` |
| Testes backend | `backend/test/cloud.integration.ts`, `invites.integration.ts` |
| Testes cliente | `tests/remote-request-budget.test.ts`, `remote-tournaments.test.ts`, `tournament-realtime.test.ts` |
| Testes de tela | `tests/components/participant-checkpoint.test.tsx`, `realtime-interface.test.tsx`, `remote-list-focus.test.tsx` |
| E2E | `e2e/cloud.spec.ts`, `invites.spec.ts` |
| Documentação | Este registro; links de continuidade no README e registro Android |

### Commits locais

- `36eff2c` — auditoria e medição inicial.
- `104829e` — snapshots confirmados e redução de refetch.
- `c0e2e3b` — checkpoint atômico de participantes.
- `40cf3ca` — placar otimista, rollback, status e proteção durante revogação.
- `21b0fe7` — concorrência de convite/checkpoint nas duas ordens de lock e adaptação dos E2E.
- Este relatório, README e matriz Android: commit documental de fechamento posterior aos cinco acima.

Sem push, deploy ou publicação. Dados existentes do usuário, configuração Docker/firewall, Auth, dependências e `metro.config.js` preservados. Somente fixtures criadas pelos testes são removidas pelos próprios runners.

## Continuação e limites conhecidos

1. Fase 1 encerrada com validação automatizada. O próximo passo recomendado é testar o novo fluxo no S25 antes do redesign, para confirmar a melhoria percebida e medir o tráfego total real. Não chamar homologação física de concluída.
2. Com S25 conectado, seguir o roteiro em `stage-6a-android-validation.md`, medindo rede real em criação, quatro nomes, checkpoint, sorteio e três resultados. Testar interrupção de conexão após commit, duas sessões, retorno do background, teclado, TalkBack e movimento reduzido. Não alterar os três encaminhamentos/rede sem necessidade.
3. O rascunho de participantes vive na tela, por conta/API/torneio. Não é fila offline durável: fechar/recarregar perde edições ainda não confirmadas; a UI avisa para confirmar antes de sair. Depois de resposta perdida e retry concluído mantendo a sala montada, adotar a lista confirmada exige a ação de revisão. A intenção já enviada é durável no journal. Editar apelido existente continua sem UI, como na base.
4. Fase 2: pesquisa visual pelo Refero se acessível; se continuar indisponível, estudar os assets/tokens e guias da skill. Fixar direção esportiva e refatorar telas em pequenas entregas. Não inventar monograma MM nem substituir a logo.
5. Fase 3: barra flutuante preservando rotas, estado, safe areas, teclado e acessibilidade. Fase 4: intro JS de marca separada da splash nativa, sorteio sem botão de pular, feedback de vitória e campeão. Não sinalizar vitória definitiva antes de confirmação.
6. Fase 5: matriz física completa no S25 e regressão web/iOS. Windows só comprovou empacotamento Hermes iOS, sem aparelho/simulador iOS. Nenhuma medição nativa de fluidez foi feita.
