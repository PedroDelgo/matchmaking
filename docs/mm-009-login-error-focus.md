# MM-009 · Foco no login web

UX09 passou de pendente no [fechamento da Fase 5](mm-008-phase5-closeout.md) a verificado em simulação web. Base publicada f5b4fd3. Correção e testes locais em f346717. A mudança se limita ao modo de entrada no navegador em AuthScreen. Reutiliza a referência de Field e o contorno de foco de 2 px do projeto. As mensagens de erro, a validação, o cliente de autenticação e o componente compartilhado foram preservados.

## Reprodução e resultado

Chromium local com 320 × 740 e 390 × 844, na rota /auth/sign-in. Antes da alteração, dois dos quatro testes UX09 falharam. Em ambas as larguras o botão Entrar reteve o foco nas duas tentativas inválidas. Os dois casos de recusa simulada já passavam.

| Envio                                           | Foco após correção | Posição vertical em ambas as larguras |
| ----------------------------------------------- | ------------------ | ------------------------------------- |
| Clique com e-mail malformado e senha vazia      | E-mail             | 327–375 px                            |
| Enter em Entrar com e-mail válido e senha vazia | Senha              | 420–468 px                            |

O teste confere foco real, contorno sólido, campo inteiro no viewport, aria-invalid e descrição acessível. Tab passa do e-mail à senha. Enter na senha preenchida com e-mail inválido retorna ao e-mail e preserva o valor da senha. As entradas inválidas não geraram POST de login. Após correção houve uma única solicitação simulada e retorno ao perfil. A recusa simulada manteve “E-mail ou senha incorretos.” sem atribuir o erro a um campo específico.

## Evidências e limites

- Playwright 10/10 em e2e/auth.spec.ts e e2e/product-experience-phase5-2.spec.ts com projetos small-mobile e mobile-390 e filtro `UX09|login retorna|retomada da conta|conta e dispositivo`. Inclui a continuação da cópia, retomada e separação de identidades. Configuração local em `.artifacts/mm009/pw.ts`.
- Jest 17/17 em tests/components/auth-flows.test.tsx. TypeScript --noEmit, Prettier --check e git diff --check passaram. A referência foi tipada com React.ComponentRef após o primeiro diagnóstico do TypeScript.
- Em `.artifacts/mm009/`, before/results e final/results contêm os pares email.png e senha.png por largura, com dados fictícios e senha vazia. A execução verified-tests/results incluiu a verificação adicional de preservação da senha. Capturas manuais do teste precedem o preenchimento da senha. Sem gravação de traces de autenticação.
- Apenas fixtures e respostas interceptadas. Sem serviços reais, aparelho físico, leitor de tela, Android ou alteração de regras. A descrição foi conferida pela árvore de acessibilidade web.

## Referências e próxima decisão

[Linear](https://refero.design/pages/2733d74d-6a4c-4455-b171-6d0de9a8e090) orientou a mensagem junto ao campo, [SeatGeek](https://refero.design/screens/4b31f5f0-f0c0-4a6a-85bf-186f68923ab7) o destino do foco, [Hims](https://refero.design/screens/ad3d803b-203d-4af8-bd93-28906769daaf) a distinção entre foco e erro e [ShareWillow](https://refero.design/pages/2d5a5742-bd78-4b6a-80d5-74ac44ba6aed) a recusa genérica.

Após revisão de Pedro, a menor candidata é MM-010, somente reproduzir B71–72 com sessão fictícia válida e cliente de torneios indisponível. Registrar se a interface pede novo login e se oferece retorno aos dados locais. Sem implementação autorizada.
