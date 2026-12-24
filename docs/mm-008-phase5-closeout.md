# MM-008 · Fechamento da Fase 5 web

**O percurso competitivo passou nos dois perfis em 320 e 390 px.** Seis itens têm evidência suficiente no recorte web, quatro têm cobertura parcial e três seguem pendentes. A prioridade é o navegador em dimensões móveis. Recomenda-se tratar primeiro o foco no login inválido.

## Base publicada

A [5.1](phase-5-product-experience-plan.md) definiu os problemas. A [5.2](phase-5-2-product-experience-continuity.md) terminou em cea4ec9 e entrou na main de PedroDelgo/matchmaking com a [5.3A](phase-5-3a-continuity.md) em 24b8c99. A [5.3B](phase-5-3b-continuity.md) chegou em 62c309b. A [MM-007](mm-007-web-homologation.md) e a [MM-007A](mm-007a-mobile-overlap.md) chegaram em b34105d946dbde9b1aff24bb611aa91609683cf6. Pedro aprovou os visuais de 5.3A, 5.3B e MM-007A. Cada envio foi confirmado por consulta à referência remota. Os 25 commits posteriores a 5118c1c até b34105d têm autoria Pedro César e e-mail igual ao do commit de referência associado a PedroDelgo. Nenhum deploy nesta etapa.

A [intro](cinematic-intro-continuity.md) teve 14 arquivos conferidos na 5.2. O vídeo matchmaking-mobile-v2.mp4 mantém o mesmo objeto Git em 7b3ac04 e b34105d. A MM-008 revisou documentos, histórico e evidências existentes sem executar testes.

## O que passou

- **44/44 na validação final da MM-007A**. Quatro percursos integrados em Chromium (organizador e espectador em 320 × 740 e 390 × 844) mais 40 regressões selecionadas da 5.3A/B em 320, 375, 390, 768 e 1440 px. Os três tamanhos adicionais tiveram regressões sem o percurso integrado completo. A rodada inicial da MM-007 teve 12/14. As rodadas anteriores ficam fora dos 44.
- Em 320 px a barra inicia em y=654. Antes de rolar, a borda inferior do segundo jogo do espectador passou de 665 para 637. A quarta linha do ranking passou de 672 para 593 no organizador e de 708 para 629 no espectador. Houve verificação de rolagem e Tab. Em 390 px, as duas capturas do espectador conservaram hashes idênticos.
- Há 26 PNGs locais em `.artifacts/mm007a/final/results/`. A ordem do sorteio e a quebra dos nomes podem variar. O organizador usou armazenamento local. O espectador usou conta e respostas simuladas. A interface apresentou os controles esperados e o placar de 3 a 1 gerou uma vitória e saldo +2. Permissões no servidor, autenticação real e sincronização concorrente continuam sem validação nesta rodada.

## Conciliação individual

Os códigos B remetem à auditoria local não rastreada `docs/phase-5-visual-excellence-audit.md` e às capturas em `.artifacts/phase5-visual-audit/baseline/`. A [revisão publicada](phase-5-visual-excellence-review.md) registra o diagnóstico anterior às correções. Verificado significa demonstração do critério no recorte citado. Parcial indica uma lacuna específica. Pendente indica ausência de prova posterior da correção.

| Item                       | Estado     | Evidência e limite                                                                                                                                                                                                    |
| -------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UX01 · Participantes       | Verificado | B08/B73. Na 5.3B, Adicionar com nomes longos termina em y=513, 481 e 456 em 320, 375 e 390 px, acima da barra. O percurso integrado adicionou quatro nomes.                                                           |
| UX02 · Densidade           | Parcial    | B24–25/B45. Em 390 px a disputa ativa na Home subiu de y=427 para 153. Torneios ganhou cartões compactos na 5.2, mas falta demonstrar mais de uma disputa inteira na primeira tela da lista.                          |
| UX03 · Busca e estados     | Verificado | B47–52 e 5.2. Cliente configurado com respostas simuladas distingue consulta, falha, nova tentativa, vazio e filtro sem resultados. Cliente ausente em B71 é outra condição.                                          |
| UX04 · Identidade e origem | Parcial    | B31/B54/B57–58. Edição local preservou a conta simulada. B68 mostra rodapé local em lista mista. Shell mantém texto genérico e falta nova prova desse caso.                                                           |
| UX05 · Formato             | Pendente   | B80. Vagas em y=1001 e Continuar em 1212 na captura histórica. CreateScreen não mudou desde a 5.2. Falta nova medição.                                                                                                |
| UX06 · Duplicidade         | Verificado | B10. Em e2e/phase5-3b-lobby.spec.ts, editar Ana preserva o foco sem aviso indevido. Após renomear para Marina, digitar marina dispara aviso.                                                                          |
| UX07 · Ranking             | Verificado | B42/B89. A 5.3A preservou tabela completa e resumo com vitórias e saldo. A MM-007A confirmou quatro linhas livres nos dois perfis com nomes longos.                                                                   |
| UX08 · Detalhes            | Verificado | B42–43/B35. Em e2e/phase5-3a.spec.ts, a expansão junto à linha expõe a sequência de vitórias, fecha por Enter e conserva foco. A regressão final incluiu esse cenário.                                                |
| UX09 · Foco do erro        | Pendente   | B37. Os dois campos estavam associados aos erros, porém o foco ficou em Entrar. A correção de foco da Sala pertence a outro formulário.                                                                               |
| UX10 · Retorno à cópia     | Verificado | B53–56. Com cliente simulado, o login retorna ao mesmo torneio, sem POST antes da confirmação e com um após confirmar. Não abrange cliente indisponível.                                                              |
| UX11 · Desempate           | Pendente   | B04–07/B76–79. A escolha manual existe. Falta demonstrar que a revisão da criação explica a regra antecipadamente.                                                                                                    |
| UX12 · Contagem            | Parcial    | B67–69. Há aviso de paginação e ação de carregar mais. Falta qualificar os números da Home junto aos contadores quando só parte dos dados foi carregada.                                                              |
| UX13 · Textos              | Parcial    | B11/B85. LobbyScreen agora diferencia sala cheia por papel e escreve confirmação corretamente. O erro de tentativa pendente foi conferido apenas no fonte. README ainda descreve sorteio pulável nas linhas 83 e 156. |

## Prioridades propostas

1. **P1 · UX09** — o foco mantido no botão dificulta corrigir o formulário pelo teclado. Depois, verificar B71–72 separadamente com sessão simulada e cliente indisponível para evitar orientação de login redundante.
2. **P2 · UX04 e UX12** — origem e totais ambíguos podem induzir interpretação incorreta dos dados. **UX05 e UX11** — excesso de rolagem e regra pouco antecipada afetam a criação. **UX02** — medir a lista antes de propor novo ajuste.
3. **P3 · UX13** — alinhar instruções de sorteio ao comportamento documentado e confirmar o texto de falha com cenário controlado.

**MM-009 proposta · Apenas login inválido no navegador.** Começar pela reprodução de B37 em 320 e 390 px com dados fictícios. Arquivos candidatos são [AuthScreen](../src/screens/AuthScreen.tsx) e [teste de autenticação](../e2e/auth.spec.ts). Conferir o suporte de referência do campo em [ui.tsx](../src/components/ui.tsx) sem ampliar o escopo para outros formulários. Dependências incluem autorização de Pedro, cliente simulado e pesquisa Refero prévia se houver mudança visual. Risco baixo e localizado na ordem de foco. Com ambos os campos inválidos, o foco deve ir ao e-mail. Com e-mail válido e senha vazia, deve ir à senha. Em ambos, preservar descrições acessíveis, manter o campo visível e impedir envio inválido. Se a reprodução já passar, registrar a prova sem mudança de produto.

Aparelho físico, teclado virtual real, build Android e serviços reais continuam pendentes fora do fechamento web. As fases 6 a 10 seguem no [backlog](matchmaking-roadmap.md), sem autorização ou calendário.
