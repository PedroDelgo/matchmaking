# Cinematic Video Intro — continuidade

Data: 14/12/2026. Branch `feat/cinematic-video-intro`, criada de `main` limpa em `5118c1c`. Entrega independente da Fase 5.2. Sem push, merge, deploy, banco, migrations ou builds Android.

> Atualização posterior: o proprietário do produto confirmou a **aprovação visual** da intro nesta conversa. A Fase 5.2 parte integralmente de `7b3ac04`; sua continuidade está em [phase-5-2-product-experience-continuity.md](phase-5-2-product-experience-continuity.md). A implementação e a estética aprovadas permanecem preservadas; as pendências de aprovação humana abaixo descrevem o fechamento histórico anterior a essa confirmação.

## Incremento 0 — auditoria e referência

Relidos Fases 4/5.1, layout, BrandExperience/BrandIntro, sessão, PresentationContext, preferências e testes. Providers, Stack e tela real permanecem montados sob a camada visual. Política `matchmaking-brand-intro-v1` e fallback de sessão em memória serão preservados.

O caminho oficial ainda não existia. Os dois MP4 otimizados fornecidos em Downloads, `matchmaking-mobile-v2(1).mp4` e `matchmaking-mobile-v2(2).mp4`, são idênticos. Copiada a segunda cópia para **`assets/video/matchmaking-mobile-v2.mp4`**, sem transcodificação. Não foram usados o master, o WebM alternativo ou gravações antigas.

| Verificação | Resultado |
| --- | --- |
| Bytes / SHA-256 | 707.790 / `d8a2b3c590a98e609720af140689100d89d4ba65281182bf080f6be06271614f` |
| Duração / resolução / proporção | 4,000 s / 1080 × 1920 / 9:16 |
| Frame rate / codec | 60 FPS; AVC `avc1.64002a` |
| Áudio | Ausente, confirmado por Video Understanding |
| Primeiro quadro | RGB 0 em todos os pixels extraídos pelo Chromium |
| Último quadro | Logo sobre branco; cantos brancos, pequena variação de compressão |
| Decodificação Chromium | Reprodução até `ended`, 240 frames reportados |

FFmpeg/FFprobe não foram encontrados no PATH. Metadados e imagens foram inspecionados com Video Understanding; extração/cor e reprodução também foram verificadas por canvas no Chromium. Evidências ignoradas: `.artifacts/cinematic-intro/source/{inspection.json,first-frame.png,last-frame.png}`. Os FPS do arquivo não garantem 60 FPS no dispositivo.

Direção pela habilidade Refero Design, com **o vídeo fornecido e seu quadro final como referência travada**. A superfície final clara favorece crossfade de 500 ms para a interface existente. Não recriar palavras/geometria, animar outra logo sobre a do vídeo ou acrescentar uma segunda intro. Enquadramento preserva o vídeo inteiro e integra as áreas excedentes à cor da composição, com prioridade ao mobile. Nenhuma direção visual nova do catálogo foi necessária.

| Decisão | Fonte / motivo |
| --- | --- |
| Usar o MP4 otimizado, inalterado | Pedido + identidade/hash verificados |
| Fundo inicial preto, superfície terminal branca | Quadros reais extraídos do próprio asset |
| Manter último quadro e crossfade de 500 ms | Quadro final claro + guia de motion; sem duplicar logo como shared element |
| Preservar sessão/providers/rota e PresentationContext | Arquitetura e garantias anteriores |
| Encerrar por `ended`, com limites de falha | Evento real de mídia; timer não substitui reprodução |
| Web com HTML video; nativo com marca estática | Escopo web e ausência de dependência nativa de vídeo |

## Incremento 1 — reprodução e lifecycle

`BrandExperience` conserva sessão, providers montados, rota, bloqueio `inert`/acessibilidade e PresentationContext. A apresentação foi extraída para `CinematicIntro.web.tsx`; o componente nativo homônimo usa somente marca estática e Reanimated já existentes, sem importar HTML, MP4 ou biblioteca de vídeo nativa. A antiga composição animada de palavras foi retirada da camada visual.

O hook `useCinematicPlayback` coordena preparing → playing → awaiting-app → transitioning → completed; fallback compartilha a saída. `ended` real inicia a conclusão. Eventos tardios/duplicados não repetem a transição ou o callback. O último quadro permanece no próprio elemento de vídeo até a saída. A interface recebe um único crossfade de **500 ms**, sem segunda sequência ou deslocamento da logo. O vídeo é removido; cleanup pausa, retira `src`, chama `load()` e cancela listeners/timers.

Limites centralizados em `motion.cinematic`: início 4 s; reprodução 9 s depois de `playing`; espera adicional do app 2,5 s; segurança da transição 620 ms. Esses limites tratam falhas, não substituem o término real. Se fontes/hidratação não terminarem, a saída revela o LoadingState real já existente. A política de sessão é marcada no início, portanto recarga durante o vídeo não o reinicia.

Na web: autoplay muted/playsInline, preload auto, sem controles, loop, PiP, reprodução remota, foco ou menu de contexto. Promise rejeitada, erro de mídia, pausa/interrupção e perda de foco conduzem à marca estática breve e crossfade. Reduced motion não monta nem requisita o MP4; preferência desconhecida conserva a preparação segura existente. Ocultar controles não protege o arquivo contra download.

`object-fit: contain` preserva a tipografia sem esticar/cortar o arquivo vertical. Áreas excedentes começam pretas; perto da superfície terminal clara, passam suavemente a branco. Não há outro asset horizontal carregado. O ponto de seleção futura é o resolver de asset do componente web; uma versão oficial horizontal poderá substituir o source escolhido por breakpoint antes da montagem.

O preview passou a servir `.mp4` como `video/mp4`, com Range/HEAD e cache imutável somente para nomes com hash. Exportação inclui o MP4 de 708 KB. Metro, dependências, HTML preto original, layout raiz e demais animações permanecem inalterados.

Validação deste incremento: TypeScript e ESLint aprovados; **26 testes em quatro suítes** (intro, lifecycle, campeão e histórico de apresentações) aprovados. Exportação aprovada. A primeira revisão real encontrou `Image.resolveAssetSource` indisponível em react-native-web; corrigido para `Asset.fromModule` do Expo já instalado, com nova exportação e reprodução real aprovadas. Essa revisão evita atribuir validade visual apenas ao TypeScript.

No fechamento deste incremento, a matriz Chromium e as gravações ainda estavam em andamento. O teste de fontes lentas inicialmente bloqueou sua própria screenshot, pois Playwright aguarda fontes antes de capturar; a captura redundante foi retirada desse cenário, mantendo todas as verificações de espera e liberação. Tentativas e arquivos preliminares permanecem na pasta ignorada.

## Incremento 2 — regressão e evidência real

Atualizado `e2e/brand-intro.spec.ts`: preservadas as garantias anteriores de sessão, convite, rota, reduced motion e storage bloqueado. Acrescentados término real/240 frames reportados, quadro terminal, transição medida, interação bloqueada/liberada, recarga durante reprodução, autoplay rejeitado, erro de mídia, pausa, blur, espera por fontes, sorteio e preparação simultânea de perfil autenticado. Em `champion-motion.spec.ts`, somente a espera pela antiga fase visual foi trocada por `playing` e as capturas foram direcionadas à pasta desta entrega; as demais asserções foram mantidas.

O monitor inicial tratava todo evento `playing` como um replay. Chromium pode emitir esse evento novamente depois de buffering; a verificação passou a exigir relógio monotônico, um único `ended` em 4 s e ausência de novo download ao navegar. A primeira tentativa falhou nessa asserção do roteiro; não houve remoção de uma garantia de replay. Dois runners preliminares foram interrompidos durante a screenshot que aguardava fontes bloqueadas. A execução corrigida abaixo terminou normalmente.

| Verificação nova desta sessão | Resultado |
| --- | --- |
| TypeScript / ESLint | Aprovados |
| Jest completo | **277/277 testes, 41/41 suítes**, sem skips ou remoção de cenários anteriores |
| Chromium, prioridade 390 × 844 | **14/14**, zero falhas/skips/flaky; `playwright-mobile-final.json` |
| Chromium, 320/375/768/1440 | **56/56**, zero falhas/skips/flaky; `playwright-responsive.json` |
| Nova captura com primeira navegação concluída, cinco larguras | **5/5**, zero falhas/skips/flaky; `playwright-recordings-final.json` |
| Exportação web / bytes do MP4 | Aprovadas; hash idêntico ao asset original |
| HTTP do vídeo | MIME `video/mp4`, Range inicial/sufixo, 416 inválido, HEAD e cache imutável aprovados; HTML permanece `no-store` |

A matriz é **14 cenários × cinco larguras = 70 execuções**, distribuída entre dois relatórios. A revisão final de cinco execuções é adicional, não outra matriz de 70. O cenário autenticado usa sessão sintética e respostas HTTP controladas; o convite também tem preview controlado. Nenhuma dessas provas certifica Auth/PostgreSQL/Realtime reais. Nenhum runner integrado que cria contas/dados foi executado.

Na revisão final, todos os vídeos terminaram em **4,000 s**, com 240 frames reportados e uma única requisição do MP4 por contexto. A navegação para Perfil não requisitou o vídeo novamente. Duração observada de `transitioning` até remoção: **504,7–514,5 ms**; mobile 390 **507,4 ms**, desktop **506,7 ms**. O CSS configura 500 ms; a diferença inclui agendamento/observação do DOM. Não houve uso do timeout de 620 ms nesses casos normais.

As primeiras gravações encerravam logo depois da mudança da URL, antes de o chunk de Perfil ficar visível. O roteiro final aguarda o título visível e captura a primeira interação completa. As cópias anteriores foram preservadas em `review-initial/`; os caminhos canônicos abaixo apontam para a revisão final.

### Revisão visual

Inspecionadas as duas gravações completas com Video Understanding, com amostragem adicional de **12 FPS na passagem para a interface**, além das capturas. Em mobile, a composição original permanece inteira; as áreas excedentes acompanham preto/branco. Em desktop, o vídeo vertical fica centralizado, sem esticar ou cortar tipografia, com laterais de superfície preta que se tornam brancas na revelação final. A origem vertical continua perceptível no enquadramento; uma versão horizontal oficial seria a melhoria adequada, sem inventar outra animação.

O quadro branco é parte do vídeo oficial, não um flash de bootstrap. A superfície terminal permanece visível e a interface aparece progressivamente, sem intervalo preto entre ambas ou corte instantâneo. A logo do vídeo se dissolve no mesmo crossfade; não há segunda logo animada para simular shared element. Header, conteúdo e navegação são revelados juntos. O caminho para Perfil e a seleção da navegação foram conferidos até o conteúdo final aparecer. Essa é revisão técnica/visual desta sessão, não aprovação estética do usuário ou homologação física.

Evidências locais ignoradas, em `.artifacts/cinematic-intro/`:

- [Gravação mobile 390 × 844](../.artifacts/cinematic-intro/mobile-transition-390.webm), **7,32 s**.
- [Gravação desktop 1440 × 1000](../.artifacts/cinematic-intro/desktop-transition-1440.webm), **7,16 s**.
- `screenshots/{320,375,390,768,1440}/01-before-javascript-black.png`, `02-video-words.png`, `03-terminal-frame.png`, `04-crossfade.png`, `05-application.png`, `06-first-interaction.png`.
- `regression/champion/{largura}/`: celebração, estatísticas e caminho do campeão.
- `source/inspection.json`, `export-verification.json`, `jest-final.json`, os três relatórios Playwright e `validation-summary.json`.
- `mobile-final/`, `responsive/`, `recordings-final/`: vídeos por cenário; falhas/roteiros preliminares em `mobile-initial/`, `mobile-targeted/` e `review-initial/`.

As gravações Playwright são de 25 FPS; não medir os FPS de runtime pela frequência da amostragem do Video Understanding nem pelos 60 FPS do asset. Não houve medição em dispositivo físico. O manifesto `validation-summary.json` inclui fases, eventos de mídia e medições do navegador. Gravações, logs, configuração pública de reprodução e scripts operacionais ficam fora do Git.

## Fechamento e reprodução

A exportação final foi refeita com as mesmas URLs públicas locais de entrada: Auth `http://127.0.0.1:54321` e API `http://127.0.0.1:8090`. Nenhum arquivo de ambiente foi alterado. O MP4 exportado, MIME, Range, HEAD e cache foram reconferidos depois dessa exportação. A inspeção dos 22 bundles não encontrou marcadores de chave `sb_secret_` ou chave privada PEM; isso é uma verificação limitada desses padrões, não uma certificação geral de segredos.

| Responsabilidade | Arquivos versionados |
| --- | --- |
| Asset original otimizado | `assets/video/matchmaking-mobile-v2.mp4` |
| Composição e sessão existente | `src/components/BrandIntro.tsx` |
| Vídeo web / fallback nativo | `src/components/CinematicIntro.web.tsx`, `src/components/CinematicIntro.tsx` |
| Lifecycle / limites | `src/features/brand/useCinematicPlayback.ts`, `src/theme/motion.ts` |
| Entrega HTTP local | `scripts/preview.cjs` |
| Testes | Dois arquivos Jest de intro/lifecycle, `e2e/brand-intro.spec.ts`, `e2e/champion-motion.spec.ts` |
| Continuidade | Este documento e `README.md` |

Commits locais desta entrega:

- `05f4f72` — `chore(brand): add verified cinematic intro asset`.
- `900d9de` — `feat(brand): integrate cinematic playback and app crossfade`.
- `22d24ef` — `test(brand): verify video lifecycle and responsive app reveal`.
- Fechamento documental: `docs: close cinematic intro integration and visual review`.

Comparação final com `5118c1c`: sem alterações no layout raiz/providers, sessão/Auth, domínio/motor, store, sincronização/checkpoints, backend, migrations, navegação, MatchReveal, ChampionReveal, logo, fontes, dependências, lockfile, HTML preto ou Metro/Worklets. Nenhum acesso de escrita ao banco ou serviço remoto; não foi feita uma nova comparação de hashes do banco. Branch `feat/cinematic-video-intro`; `main` preservada. Sem push, merge, deploy, build Android ou implementação da Fase 5.2. A conferência do worktree após o commit documental consta no relatório final da sessão.

Para abrir a exportação existente em um terminal livre:

```powershell
npm.cmd run preview
```

Endereço padrão: **http://127.0.0.1:8081**. Reiniciar um preview antigo é necessário para carregar as mudanças de MIME/Range do script. Nesta sessão, o preview antigo em 8081 foi preservado; a revisão usou o script atualizado em **http://127.0.0.1:8082**, com wrapper operacional ignorado em `.artifacts/cinematic-intro/preview.cjs`. Esse preview de revisão permanece disponível ao final. Uma **nova aba/sessão** permite rever a intro; recarregar a mesma aba conserva a política de não repetir. Reduced motion ativo apresenta o destino diretamente.

Para reconstruir e validar usando a configuração pública local já preparada pelo projeto:

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test -- --silent
npm.cmd run build:web
$env:PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH = "$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = Join-Path (Get-Location) '.artifacts/cinematic-intro/playwright-reproduction.json'
node node_modules/@playwright/test/cli.js test e2e/brand-intro.spec.ts e2e/champion-motion.spec.ts --reporter=list,json
```

A reprodução padrão usa o preview atualizado em 8081. Para reutilizar o preview de revisão em 8082, acrescentar `--config .artifacts/cinematic-intro/playwright.config.ts`. O teste de sessão autenticada controlada pressupõe o Auth público local em 54321; ele intercepta as respostas e bloqueia os demais serviços, sem autenticar uma conta real. Não usar runners integrados para simplesmente abrir o aplicativo.

Limites: Chromium web local homologado neste recorte; Safari/Firefox, autoplay/playsInline no iOS real e execução Android/iOS não foram homologados. Nativo utiliza a marca estática, não o vídeo. Autorização/Realtime reais não foram revalidados; suas implementações foram preservadas. Uma versão horizontal oficial continua sendo evolução futura de enquadramento, sem carregar duas fontes ao mesmo tempo. A entrega está pronta para revisão visual do usuário pelos vídeos e pelo preview; aprovação humana da estética permanece com o usuário.
