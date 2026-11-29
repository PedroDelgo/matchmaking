# Etapa 6A — preparação Android e staging

Iniciada em **29/11/2026**, no Windows/PowerShell, Node **24.22.1**. Esta etapa prepara a homologação; não há acesso ao Galaxy S25 Ultra, execução nativa, APK/IPA, build EAS, ambiente remoto, push ou deploy.

## Auditoria inicial e preservação

`main` em **`2d69ea4`**, limpa e sincronizada com `origin/main`. Os oito commits da 5E já foram enviados por autorização posterior; o estado ao encerrar o relatório 5E é histórico. Status, branch, 30 commits, diffs normal/cached e arquivos não rastreados foram examinados antes das edições. Nenhum AGENTS adicional foi encontrado.

Foram lidos README/5E e inspecionados Expo, scripts, Auth, API, Realtime, dependências nativas e configuração pública de exemplo. Já existiam scheme `matchmaking`, teclado Android resize, SafeArea/KeyboardAvoidingView, BackHandler da criação, SecureStore fragmentado, PKCE, modais, redução de movimento, journal, cache isolado e reconciliação Realtime. Motor/store/envelope local e identidade visual são preservados.

Base reexecutada: TypeScript app/backend e ESLint aprovados, **199 Jest/30 suítes**, **5 Node**, **48 PostgreSQL**, **15 Auth** e **10 Realtime** aprovados. Os runners de integração foram executados em sequência, incluindo o restart isolado da suíte Realtime. Docker estava parado e foi iniciado, depois `auth:local` recuperou a stack existente; sem reset, exclusão de volumes, mudança de chaves/pepper ou configuração LAN ativa.

## Checkpoint A — development build

- Expo **58.0.26** e React Native **0.88.1** preservados. Acrescentado `expo-dev-client` **58.0.22**, com faixa **`~58.0.21`** indicada pela matriz do Expo instalado e versão concreta no lockfile. A instalação acrescentou sete pacotes, sem atualizar o SDK.
- Plugins incluem `expo-dev-client`, mantendo scheme, package `app.matchmaking.local`, orientação default e teclado resize. Não há projectId EAS ou conta inventada.
- `eas.json` contém somente perfil `development`, interno, developmentClient e APK. É preparação; nenhum comando EAS/login/link/build hospedado foi executado.
- `start`, `android` e `ios` usam `--go` explícito: instalar dev client não muda silenciosamente o destino anterior para um binário ainda ausente. `android:dev` inicia Metro para development build; `android:build:local` reserva compilação local com dispositivo quando SDK/JDK estiverem disponíveis.
- `.gitignore` protege projetos nativos gerados, binários e chaves; `.easignore` também exclui env reais, backend, Supabase e artefatos de um futuro arquivo de build. A seleção do arquivo de upload deverá ser revisada antes de qualquer build externo autorizado.

`expo config --type introspect --json` executado com sucesso, sem JDK/SDK ou build externo. O manifesto resolvido contém `matchmaking` e `exp+matchmaking`, MainActivity `singleTask`, `adjustResize` e regras `secure_store_backup_rules`/`secure_store_data_extraction_rules`. Isso valida configuração/plugins, não compilação Gradle ou comportamento Android. Backup geral segue a configuração existente; excluir tokens SecureStore não define a política de backup de torneios/journal.

Depois foi executado `expo prebuild --platform android --no-install` em **duas cópias isoladas em `.artifacts/stage6a/`**, sem criar `android/` no projeto principal. O primeiro revelou o aviso real de que `userInterfaceStyle: light` não seria aplicado sem `expo-system-ui`. Acrescentados módulo/plugin **`expo-system-ui ~58.0.7`**, compatíveis com o SDK instalado; o segundo prebuild passou sem esse aviso e gerou `expo_system_ui_user_interface_style=light`. Nenhuma versão de Expo/React Native mudou. A [documentação SystemUI](https://docs.expo.dev/versions/v58.0.0/sdk/system-ui/) confirma essa dependência.

Verificados no projeto gerado: `singleTask`, orientação livre, `adjustResize`, os dois schemes e exclusões SecureStore. O manifesto **Debug** permite cleartext para desenvolvimento LAN; o manifesto principal não ganhou permissão global de HTTP. Merge/compilação Release e rede no aparelho não foram executados; staging deverá exigir HTTPS. Hermes/New Architecture/edge-to-edge permanecem os padrões gerados do SDK. Artefatos gerados são ignorados e não são binários ou fontes nativas entregues no Git.

ADB, emulator, java/javac não encontrados no PATH; ADB também ausente no caminho padrão `%LOCALAPPDATA%\Android\Sdk`. Nenhum SDK/JDK grande foi instalado. Expo Go continua o caminho básico; scheme próprio, cold/warm links e persistência nativa exigem development build/aparelho.

Referências oficiais consultadas: [development builds](https://docs.expo.dev/develop/development-builds/introduction/), [DevClient SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/dev-client/), [compilação local](https://docs.expo.dev/guides/local-app-development/) e [deep links](https://docs.expo.dev/linking/into-your-app/).

## Compatibilidade e dependências — estado inicial

`check:deps` online, nesta data, recomendou Expo `~58.1.0`, Crypto `~58.0.9`, Router `~58.0.33` e Jest Expo `~58.0.16`, falhando na checagem de alinhamento ao catálogo atual. Isso difere da matriz reproduzida do SDK instalado. A checagem em `EXPO_OFFLINE=1` passou contra essa matriz, com o aviso explícito do Expo de validação menos confiável offline. Não se registra a consulta online como aprovada, nem se aplica upgrade de Expo/React Native para silenciar o aviso. As atualizações precisam de avaliação isolada antes de uma publicação.

Auditoria npm inicial: 22 moderados, zero altos/críticos. O [plano de staging](staging-plan.md) detalhará origem, alcance e alternativas; sem `audit fix --force`.

## LAN — inspeção e gate

Interface Ethernet encontrada em **192.168.0.156**, gateway **192.168.0.1**. Endereço pode mudar. A interface WSL tem outro IPv4 privado e não é assumida como rota do telefone. **O perfil Ethernet atual é Público**, conforme consulta somente leitura. Não houve alteração de perfil/regras/firewall. Antes de testar LAN, o usuário deve confirmar que está em rede confiável e ajustar o perfil para Privado se apropriado; não criar exceção ampla em rede Pública.

Portas necessárias: Expo/Metro 8081, API 8090, Supabase Auth/Data API/WebSocket 54321. PostgreSQL 54322 e Mailpit 54324 permanecem fora do acesso do telefone. HTTP LAN web não garante WebCrypto; o caminho nativo de desenvolvimento é distinto de uma futura origem HTTPS de staging.

A consulta encontrou regras **Allow** existentes para Node/Docker no perfil Público e bindings Docker `0.0.0.0`/`::` para 54321, 54322 e 54324. Portanto **não se comprovou isolamento de banco/Mailpit na LAN**; a simples ausência de uma regra nova não garante bloqueio. Não alteramos essas regras. A stack deste projeto será parada com backup padrão ao terminar as provas, preservando volumes; o roteiro abaixo exige isolamento/verificação antes de reiniciá-la para o S25.

## Checkpoint B — inspeção sem mutação

`npm.cmd run mobile:setup -- --mode web` inspeciona loopback; Android exige `--mode android --ip <IPv4 atribuído>`, com callback Expo Go exato ou `--callback matchmaking://auth/callback` para development build. O plano gerado distingue `--go` de `--dev-client`. Staging exige três origens DNS HTTPS explícitas e não gera comandos de provisionamento.

O script lê configuração/env em memória, omite chaves e valores de erro, recusa segredo em configuração pública, IP inválido/não atribuído, URLs inseguras e CORS amplo. Compara endereço navegável dos e-mails com `external_url`, preserva issuer loopback da API e verifica callback exato. Não escreve arquivo, altera credencial, inicia serviço, consulta projeto remoto ou modifica firewall. Coerência de configuração não comprova que serviço, rota, TLS ou WebSocket estão funcionando.

**Nove testes Node** passaram, incluindo CLI sem mutação e ausência de segredos no output. Inspeção real recusou prontidão Android pois o ambiente permanece loopback, sem callback Expo Go LAN e sem bind/CORS/origem de convite LAN. Isso é o comportamento esperado antes da preparação manual. Na inspeção web, a variável de URL da API não estava no arquivo público existente; o script pede defini-la no processo, conforme o procedimento anterior, sem sobrescrever `.env.local`.

## Checkpoint C — links e movimento

Encontrados e corrigidos problemas reproduzíveis, sem alterar layout/design system:

- A ampliação do QR usava fade apesar da preferência de movimento reduzido. Agora reutiliza `useReducedMotion` e o fechamento Android preserva o QR original.
- Link nativo quente inválido mantinha prévia/apelido/continuação do convite anterior. Trocar A→B podia receber resposta tardia da prévia ou do aceite A e substituir B. Novo link agora limpa o estado, invalida gerações e preserva o journal da requisição já enviada, sem reenviar o POST.
- O processamento da primeira URL era deduplicado antes de sua microtask executar; remontagem de efeitos podia cancelar o processamento e perder o link. A marcação agora só ocorre quando o efeito vivo consome a URL.
- A mesma corrida de aceite foi confirmada no handler web de `hashchange`/`popstate` e corrigida; o fragmento continua removido antes das requisições.

**Nove novos casos Jest**: dois QR, seis links nativos e um web. Sete casos falharam antes de suas correções; os demais preservam retorno de Auth/serialização. O total final de **208 testes/32 suítes** passou, com TypeScript app/backend e ESLint. Isso é prova da lógica React e das cercas, não entrega de deep link pelo Android real. Cadastro, confirmação, refresh, logout, recuperação e convidado foram novamente exercitados no Auth local real; sem enfraquecer PKCE/JWT.

Skill Refero e guia de movimento consultados, referência travada no componente e [design existente](design-decisions.md). A consulta ao catálogo retornou `NO_SUBSCRIPTION`. Sem novos assets, cor, fonte, animação pesada ou redesign.

## Próximos checkpoints

Em andamento: roteiro com critérios de aprovação, plano operacional e matriz completa de navegador. Depois: exportação web estável, inspeção de segredos/fixtures e fechamento documental. Os bundles Hermes Android/iOS finais já foram exportados; não são APK/IPA. Esses itens pendentes não são declarados concluídos neste checkpoint.
