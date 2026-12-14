# Fase 5.2 — orientação e tarefa principal

Data: 14/12/2026. Branch `feat/product-experience-phase5-2`, criada diretamente de **`feat/cinematic-video-intro` / `7b3ac04`**, com worktree limpo. `main` continua em `5118c1c`; não é a base desta entrega. Não havia branch 5.2 divergente ou alterações em andamento.

## Base e aceite

Relidos o README, a continuidade cinematográfica e o plano da Fase 5.1; inspecionados sala, Home, Torneios, Perfil, Auth, importação e cliente remoto. Os quatro commits `05f4f72`, `900d9de`, `22d24ef` e `7b3ac04` estão na base. **O proprietário aprovou visualmente a nova intro nesta conversa.** A aprovação substitui a pendência de revisão humana registrada no fechamento histórico da intro.

A intro não será redesenhada. Arquivo MP4, componentes web/nativo, BrandExperience, hook, sessão, PresentationContext, tokens de motion, HTML preto, entrega HTTP, layout raiz, Metro e dependências estão registrados por SHA-256 em `.artifacts/phase5-2/20261214/protected-intro-baseline.json`. A guarda `protected-intro.cjs` deve confirmar sua igualdade ao final de cada incremento. MP4: `d8a2b3c590a98e609720af140689100d89d4ba65281182bf080f6be06271614f`.

Recorte autorizado pelo roadmap 5.1: **UX01–04**, copy relacionada e retorno da importação após login (**UX10**). Sem novo formato, regra competitiva, identidade social ou funcionalidade da Fase 5.3. Preservar rascunhos, IDs, vínculos, revisão, parâmetros de origem, retorno, reduced motion, navegação flutuante e todas as apresentações existentes. Banco, migrations, permissões e contratos de sincronização permanecem fora do recorte. Sem push, merge na main, deploy ou build Android.

| Entrega incremental | Critério de aceite |
| --- | --- |
| Sala e intenção de importação — UX01/10 | Nome e Adicionar alcançáveis na primeira viewport de 390 px; importação secundária; login retorna ao campeonato certo e exige nova confirmação, sem cópia automática |
| Estados de listas — UX03 | Loading, falha, filtro sem resultados e vazio confirmado separados; dados já carregados continuam visíveis quando o cliente os preserva; filtro local não exibe erro da nuvem |
| Retomar campeonatos — UX02 | Home com atividade aproxima a lista e ações; primeiro acesso preserva a apresentação existente; cards e filtros mais compactos sem perder origem, status e destino |
| Conta e dispositivo — UX04 | Identidade exibida corresponde ao contexto; editores e textos distinguem conta/dispositivo; nenhum vínculo ou envio de torneio inferido pelo apelido |

## Referência e decisões antes da implementação

Aplicada a habilidade Refero Design. Consulta ao catálogo nesta sessão retornou **`NO_SUBSCRIPTION`**; não foram inspecionadas novas referências de terceiros. Fontes efetivas: capturas auditadas em `.artifacts/phase5-product/20261214/`, componentes/tokens atuais e guias locais `craft-details.md`/`visual-workflow.md`. Foram inspecionadas a sala criada, Home com atividade e conta conectada da auditoria. Esses três estados demonstram a distância da ação e a ambiguidade que esta fase deve corrigir.

**Referência principal: o próprio Matchmaking.** Preservar Barlow/Inter, laranja de ação/seleção, superfícies grafite/preto, canvas claro, logo e navegação. A alteração é de hierarquia/densidade e linguagem, sem nova direção visual ou assets gerados.

| Decisão | Fonte | Papel / motivo |
| --- | --- | --- |
| Colocar participantes antes da importação | UX01 e captura da sala criada | A ação primária é reunir jogadores; cópia é uma intenção secundária explícita |
| Não declarar vazio durante consulta/falha | UX03 e estados reais do cliente | Contagem zero ainda não demonstra ausência de campeonatos |
| Reduzir promoção quando há atividade | UX02 e Home populada | A lista operacional ganha precedência sem substituir a Home de primeiro acesso |
| Nomear conta e dispositivo | UX04 e conta conectada | Apelidos não representam identidade/vínculo comum |
| Retorno de Auth por destinos permitidos | UX10 e fluxo existente | Preservar intenção sem redirecionamento arbitrário nem importação automática |

## Incremento 0 — recuperação concluída

Branch criada sem merge, reset ou stash. Intro íntegra por hash dos arquivos protegidos; testes da entrega anterior permanecem evidência histórica, não uma execução nova da Fase 5.2. Próximo incremento: sala e retorno da importação, seguido de validação específica e atualização deste registro.
