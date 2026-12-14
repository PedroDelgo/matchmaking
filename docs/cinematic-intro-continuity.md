# Cinematic Video Intro — continuidade

Data: 14/12/2026. Branch `feat/cinematic-video-intro`, criada de `main` limpa em `5118c1c`. Entrega independente da Fase 5.2. Sem push, merge, deploy, banco, migrations ou builds Android.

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

Em andamento: matriz Chromium nas cinco larguras, sessão autenticada controlada, convites, falhas e regressões de sorteio/campeão; gravações finais e inspeção visual. O teste de fontes lentas inicialmente bloqueou sua própria screenshot, pois Playwright aguarda fontes antes de capturar; a captura redundante foi retirada desse cenário, mantendo todas as verificações de espera e liberação. Tentativas e arquivos preliminares permanecem na pasta ignorada.
