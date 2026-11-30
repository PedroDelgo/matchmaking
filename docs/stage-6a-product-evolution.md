# Evolução de produto — 6A.4 a 6A.8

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
| 1 / 6A.4 — performance e consistência | Auditoria concluída; implementação a seguir |
| 2 / 6A.6 — design system e telas | Pendente; pesquisa Refero antes de implementar |
| 3 / 6A.7 — navegação flutuante | Pendente |
| 4 / 6A.5 — intro e momentos competitivos | Pendente |
| 5 / 6A.8 — homologação Android | Pendente; aparelho indisponível na sonda inicial |
