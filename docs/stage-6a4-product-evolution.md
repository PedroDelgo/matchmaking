# Evolu??o de produto ? 6A.4 a 6A.8

## Auditoria inicial ? 04/12/2026, antes das mudan?as

Estado de entrada: main; altera??o preexistente em `scripts/auth-local.mjs` (key_ops da chave local), preservada fora dos commits desta entrega. Nenhuma mudan?a autorizada em Docker/firewall/exposi??o. Worklets: preservar `metro.config.js`, inlineRequires exclusivo Android.

### Arquitetura e diagn?stico

- `useAppStore`: motor puro, envelope local versionado, AsyncStorage/localStorage, rascunho de cria??o persistido. O formul?rio valida localmente e n?o envia HTTP ao digitar. A confirma??o usa ref de exclus?o de toques e journal idempotente na nuvem; preservar.
- `RemoteTournaments`: cache por conta/API, gera??o de acesso, deduplica??o de GET concorrente, journal dur?vel antes de POST, retry expl?cito, servidor autoritativo. `operation` recebe snapshot completo, mas inicia GET da lista e aguarda GET de detalhe ap?s cada POST. S?o duas leituras adicionais por inten??o. Recibos antigos precisam continuar reconciliando a vers?o atual.
- `LobbyScreen`: cada adicionar/remover remoto chama um comando. N?o h? edi??o em lote. Backend possui add/remove/draw transacionais com lock por torneio e revis?o otimista, mas nenhum checkpoint da lista. N?o substituir lista sem expectedRevision.
- `MatchScreen`: placares s?o locais at? revis?o/confirma??o. Dialog permanece aberto enquanto aguarda HTTP; feedback definitivo e navega??o dependem da confirma??o. Falta indica??o imediata provis?ria ao confirmar.
- `TournamentRealtime`: uma assinatura com contagem de refer?ncias por torneio focado; reconcilia antes e depois de subscribe (fechar lacuna ? necess?rio), coalesce de 80 ms e backoff. Preservar reconex?o, revoga??o e rejei??o de leituras antigas. O cursor de acesso avan?a junto com snapshots competitivos.
- `InviteManager`: efeito depende de status Realtime e accessSequence, refazendo duas consultas administrativas em transi??es competitivas; efeito inicial separado duplica consultas. Separar invalida??es competitivas das administrativas.
- `useRemoteListRefresh`: lista ao focar Home/Torneios; n?o h? assinatura por lista. Atualizar resumo em cache a partir de snapshots confirmados evita reler a lista por microaltera??o.

### Telas, identidade e movimento existentes

Home/Torneios ? cria??o em tr?s etapas ? sala ? sorteio ? chaveamento ? placar ? campe?o/estat?sticas; convites e importa??o separados. Tokens em `src/theme/tokens.ts`, motion em `src/theme/motion.ts`, UI compartilhada em `ui`, `Shell`, `tournament`. Reanimated/Worklets, redu??o de movimento, sequ?ncias de sorteio/campe?o e cleanup j? existem. Asset oficial localizado: `assets/brand/logo.png`; n?o h? monograma separado nem tipografia vetorial da marca. Fontes Inter e Barlow Condensed j? empacotadas. Nada disso ser? substitu?do na Fase 1.

### Plano incremental e decis?es antes da implementa??o

1. Medir fluxo determin?stico de quatro jogadores e registrar contagens de GET/POST; distinguir harness de testes de medi??o em aparelho.
2. Aproveitar snapshots confirmados: resposta inclui watermark e replay expl?cito; replay/servidor antigo continuam com releitura. Atualizar resumos pontualmente, impedir resposta antiga de sobrescrever cache.
3. Checkpoint de participantes no mesmo `/commands`, com revis?o, valida??o estrita, autoriza??o existente e uma transa??o. In?cio pode confirmar participantes e sortear atomicamente. Manter IDs existentes e rebaixamento de acesso ao remover vaga; n?o reaplicar lista ap?s conflito.
4. Rascunho visual da sala e feedback imediato de resultado ainda provis?rio, sem celebrar campe?o antes da confirma??o. Sem fila offline nova.
5. Testar idempot?ncia, rollback, concorr?ncia, perda de resposta, conta/revoga??o, Realtime e fluxos existentes antes do pr?ximo est?gio.

### Refer?ncias e dire??o da Fase 1

Refero consultado em 04/12: NO_SUBSCRIPTION. Conforme pedido, seguir com sistema existente. Alvo travado: componentes reais do Matchmaking, cores/tipografia/raios atuais; `references/craft-details.md` da habilidade Refero fundamenta foco vis?vel, r?tulos e ?reas de toque. N?o ? um redesign nesta fase.

| Decis?o | Fonte | Papel |
| --- | --- | --- |
| Confirmar participantes em lote | Brief e sala existente | CTA expl?cito e rascunho distinguido do confirmado |
| Salvando/erro inline | Brief e Notice/Text existentes | Feedback acess?vel, sem overlay bloqueando a tela |
| Cor laranja nas a??es | Tokens oficiais | N?o modificar paleta nem logo na Fase 1 |

## Valida??o e resultados

Pendente: medi??es antes/depois, testes e commits ser?o registrados aqui.

## Continuidade

Fases 2 (design system/redesign), 3 (navega??o), 4 (anima??es) e 5 (homologa??o Android) ainda n?o iniciadas. Homologa??o f?sica depende de aparelho e ADB dispon?veis neste notebook; testes automatizados web n?o ser?o apresentados como evid?ncia Android. A ordem de execu??o do brief prevalece sobre a numera??o das etapas.
