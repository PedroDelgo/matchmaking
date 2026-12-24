# MM-012 | Pontos corridos na conta

Base publicada da MM-011 em `d6151895f25a19933641500aa9695a39ac5f13a4`. Trabalho local na branch `feat/mm-012-round-robin-cloud`, em revisão. Nenhuma migração aplicada fora do PostgreSQL temporário.

## Experiência e contrato

- A lista do serviço compatível anuncia `leagueVersion: 2`. A criação e a cópia exigem uma consulta bem-sucedida na conta atual. Ausência da versão ou falha deixa disponível o caminho local. Uma cópia pede revisão e confirmação, mantém o original no dispositivo e não sincroniza alterações futuras entre as duas entidades. Trocar de conta encerra a revisão.
- A API recebe `round_robin`. O servidor valida o snapshot de liga v2 e a consistência das rodadas, confrontos, resultados e decisão. O mata-mata mantém v1. A [migração](../supabase/migrations/20261224001000_round_robin.sql) dá aos registros anteriores o formato eliminatório. A versão do comando permanece 1.
- Quatro ou oito participantes jogam uma vez por rodada, em turno único de 3 ou 7 rodadas e 6 ou 28 partidas. Vitória vale três pontos, empate um e derrota zero. O saldo e os pontos marcados separam participantes empatados em pontos de liga. Só o organizador confirma um campeão entre líderes ainda empatados após o último resultado. Corrigir um jogo mantém os outros e remove a decisão se os líderes mudarem.
- Convites de jogador utilizam uma vaga, espectadores acompanham. Ambos consultam, apenas o organizador altera resultados. A gravação usa bloqueio, revisão esperada, recibo e sinal na mesma transação. Em resposta perdida, repetir a intenção com a mesma chave evita duplicar a operação. A liga exibe resultados confirmados. A sequência de sincronização e a invalidação de acesso protegem contra respostas atrasadas.
- Referências da revisão prévia — [SAP Good Energy](https://refero.design/styles/311c13ac-bb43-44fe-858b-39f350505866) e [Strava](https://refero.design/styles/dd3513c1-ac8a-48dd-a74c-1036c3ff333b) para hierarquia e acento, [Apple Sports](https://refero.design/screens/6e282d30-4499-480d-93ea-3ab8ee8e6d4c) para placar, [Apple Games](https://refero.design/flows/9783) para convites, [Kann](https://refero.design/screens/7e197bf9-e28c-45ad-b7a0-51ad33699eb7) e [1Password](https://refero.design/screens/9ddc6423-271a-4a07-9d50-9d6279f22892) para origem e confirmação.

## Verificação local

| Prova                                                                              | Resultado                                                                                                                                                                                                                                                                         |
| ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `node --import tsx backend/test/isolated-postgres.ts`                              | 56/56 em instalação nova e 56/56 em atualização com dados legados. Recibos, concorrência, rollback, permissões, RLS, convites de jogador e espectador, revogação, liga de oito e validação de cópia.                                                                              |
| `node --import tsx --test backend/test/commands.test.ts backend/test/cors.test.ts` | 6/6                                                                                                                                                                                                                                                                               |
| Jest dirigido                                                                      | 133/133 em 15 suítes, incluindo sinais simulados duplicados, restrição de escrita, troca de conta, ausência de versão e falha de rede.                                                                                                                                            |
| `node --import tsx backend/test/isolated-postgres.ts final`                        | Chromium em dois contextos por largura, com API e banco locais. Criação, convite por link e rodadas em 320, 375, 390, 768 e 1440 px. Percurso completo em 320 e 390 px, incluindo perda de resposta, repetição, título, correção, recarga, revogação HTTP 403 e cópia confirmada. |
| Playwright com fixtures                                                            | 39 passaram e 6 foram ignorados pela seleção de larguras da MM-007. Liga local, mata-mata, retomada, conta e origens nas suítes MM-007, MM-010, MM-011, Fase 5.2 e torneio.                                                                                                       |
| Qualidade                                                                          | TypeScript cliente e backend, ESLint e Prettier nos arquivos TS/TSX alterados e verificação do diff.                                                                                                                                                                              |

**Caso decisivo.** Com seis 0–0, o organizador escolheu A. B × C passou a 1–1. O título sumiu, B e C ficaram como únicos líderes e os cinco jogos independentes permaneceram intactos. Com C × D em 1–0, C terminou com cinco pontos. A visão do espectador foi reconciliada pelo controle de atualização. O teste Jest verifica separadamente a reconciliação automática com transporte simulado.

**Reprodução e limites.** O [runner](../backend/test/isolated-postgres.ts) usa Docker Desktop local, imagem em cache postgres:17-alpine, armazenamento temporário e porta aleatória em loopback. O modo web lê a exportação Expo offline em `.artifacts/mm012/final` com Auth simulado em 127.0.0.1 porta 54321 e API interceptada na porta 54322. O [cenário](../backend/test/league-browser.ts) usa identidades fictícias e chaves efêmeras. Capturas locais em `.artifacts/mm012/sessions-1798126491712`. A prova não cobre Auth ou Realtime hospedados, leitura física de QR, Android ou produção. Antes de qualquer disponibilização externa, revisar a migração, compatibilidade dos clientes e atualização em serviço autorizado.

## Histórico local

- `e8624e3` — contrato, persistência e decisões da liga.
- `f1e1d1a` — instalação e atualização isoladas, acesso e repetição.
- `fa53026` — criação e cópia por conta.
- `1ad3f3c` — rodadas, classificação e papéis.
- `90ca352` — homologação em duas sessões.

Aguardando revisão visual e autorização separada de publicação.
