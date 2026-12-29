# Auditoria e notas de implementação — SA Launcher

Data da inspeção: 2026-12-29. Repositório auditado: `SlovkMiller/sa-launcher`, HEAD de referência `51211f7` (`main`), release anterior `v0.1.9`.

## Releases oficiais consultadas

- Releases: https://github.com/SlovkMiller/sa-launcher/releases
- GitHub Releases API: https://api.github.com/repos/SlovkMiller/sa-launcher/releases
- A release estável mais recente na consulta era `v0.1.9`, publicada em 2026-12-29. O manifesto público verificado identifica `windows-x86_64` e assinatura; não havia changelog detalhado nessa release. Commits não devem ser tratados como releases.
- A configuração do atualizador já usa o Tauri Updater e aponta para `releases/latest/download/latest.json`; não foi adicionado um segundo atualizador.

## Pacotes fornecidos e verificação somente de leitura

Os arquivos anexados foram inspecionados localmente; nenhum binário foi executado.

- `SA_-_Essentials_Pack.zip` — SHA-256 `7df84875fa815ae6febcf3fabfb6d09ea7df9a0861f418d4eb4ac28cd9b36bda`; 131 entradas. O README de Essentials declara pacote `01/10/26` e lista EXE 1.0 US Hoodlum com patch Large Address Aware, Silent ASI Loader 1.5, CLEO 4.4.4, CLEO+ 1.2.0, ModLoader 0.3.10, SilentPatch Build 34.1, Widescreen Fix de 29-11-2024, Windowed Mode 2.2, Framerate Vigilante, CrashInfo, RepairGTA, RunDLL32 Fix e NoDEP.
- O ZIP contém `gta_sa.exe` (14.383.616 bytes) e `gta_sa.pdb`. O README recomenda downgrade para Steam/Rockstar Launcher. O instalador não deve substituir esses arquivos; qualquer incompatibilidade deve bloquear ou requerer confirmação explícita, sem downgrade automático.
- O ZIP não contém os arquivos do fastman92. O controle que antes marcava fastman92 como parte do Essentials era enganoso e foi removido do formulário. O preview/preparação atual são chamados com `includeFastman: false`.
- `SA_-_fastman92_limit_adjuster.7z` — SHA-256 `ef71fb1846c45a381dbbd32c09e4f82b18bc1b96e405700c948bc91f18d44407`. Estrutura principal: pasta `$fastman92 limit adjuster`, com `$fastman92limitAdjuster.asi`, DLLs e arquivos de dados, além de documentação. O README identifica a versão 6.5 e limita o suporte Windows x86 para SA a executáveis específicos; entre eles GTA SA 1.0 US HOODLUM com exatamente 14.383.616 bytes. A documentação recomenda instalar arquivos na raiz do jogo, não em ModLoader nem Scripts, pois isso pode alterar a ordem de carregamento.
- A igualdade de tamanho de arquivo não é prova suficiente de identidade/compatibilidade; eventual instalação fastman deve validar versão do executável e apresentar todos os destinos que serão escritos, com backup e consentimento.

## Limites de mídia e proveniência visual

- A busca por capturas de GTA SA não encontrou uma captura de Los Santos em GTA San Andreas com licença de reutilização claramente documentada que pudesse ser incluída com segurança.
- A categoria consultada no Wikimedia Commons: https://commons.wikimedia.org/wiki/Category:Grand_Theft_Auto:_San_Andreas. Os itens revisados não satisfaziam simultaneamente o requisito de screenshot de Los Santos no GTA SA e licença adequada (um resultado era fotografia real; outro era conteúdo de GTA V).
- Por orientação explícita do proprietário, não utilizar fotografias reais de Los Angeles nem screenshots de GTA V. `src/assets/san-andreas-skyline.svg` foi redesenhado como ilustração vetorial original criada para o launcher; a Home a identifica visivelmente como arte original, não como captura de GTA San Andreas. Nenhuma imagem externa foi incorporada como screenshot.
- Até que o proprietário forneça uma captura própria/licenciada ou uma licença reutilizável seja comprovada, a interface deve continuar sem incorporar screenshots externos não autorizados.

## Estado técnico de baseline

- `npm ci --ignore-scripts` e `npm run build` passaram inicialmente.
- `cargo check --locked` não conseguiu chegar à validação do código: o ambiente de build Linux carece do pacote de sistema GTK `gdk-3.0` requerido por GDK/Tauri. Isso é uma limitação do ambiente, não evidência de erro Rust.

## Pesquisa visual adicional para o redesign (2026-12-29)

- Consulta atualizada da categoria do Commons: https://commons.wikimedia.org/wiki/Category:Grand_Theft_Auto:_San_Andreas. Os seis arquivos relacionados são uma foto de posto de gasolina com grafite, logotipos, imagem do HUD, foto de mídia física e outros; não há screenshot licenciada de Los Santos no jogo que sirva como banner. A subcategoria Los Santos também foi revisada.
- Página de Los Santos da San Andreas Wiki: https://sanandreas.fandom.com/wiki/Los_Santos. Mostra imagens associadas à página, mas não fornece uma licença clara para redistribuir os screenshots do jogo; a licença CC BY-SA do conteúdo comunitário não substitui automaticamente os direitos sobre imagens do jogo.
- Resultados MobyGames/Fandom visualmente mostram cenas do GTA SA, mas não comprovam uma licença de reutilização apropriada; por isso, não integrar nem atribuir licença presumida.
- A segunda capa gerada foi rejeitada por parecer uma paisagem promocional genérica, não uma captura verificável do GTA San Andreas. Ela foi removida e não é enviada no produto. Nunca chamar arte gerada ou desenhada de captura autêntica de GTA SA.

## Redesign em andamento e limites funcionais

- A Home agora mostra validação real do executável, perfil selecionado, total de perfis persistidos, inventário de arquivos detectados e estado de atualização apenas quando o Tauri Updater encontra uma versão. Os arquivos detectados pela rotina atual incluem itens de ModLoader, CLEO e `.asi` na raiz; a contagem é **global**, não uma contagem de mods por perfil.
- A biblioteca de perfis inclui ação para iniciar diretamente o perfil clicado; a chamada passa pelo validador da instalação e pelo comando Tauri existente. Não foi possível validar a execução de GTA em runtime nesta máquina.
- DM Sans e Manrope são empacotadas localmente via `@fontsource`; as famílias originais estão sob SIL Open Font License. Ícones continuam consistentes via `lucide-react`/Lucide (pacote sob licença ISC). A arte SVG é original, sem dependência externa.
- O perfil ModLoader gerado usa `ExcludeAllMods = true` e inclui a pasta `_ESSENTIALS` compartilhada e sua pasta `SA_LAUNCHER_<id>`. Isso separa mods carregados pelo ModLoader, mas não isola totalmente plugins CLEO/ASI instalados globalmente na raiz; `-nomods` também não descarrega esses plugins. Não afirmar isolamento de toda a instalação.
- Vanilla não instala Essentials. O instalador trabalha com uma allowlist observada no ZIP e não aprova `gta_sa.exe`/`.pdb`; o ZIP contém esses arquivos e recomenda downgrade em algumas lojas, que não deve ser aplicado automaticamente. O fastman92 está em arquivo `.7z` separado e **não foi integrado ao instalador**; sua compatibilidade/instalação é pendência, não funcionalidade pronta.
- Explorar abre fontes externas reais e informa que não baixa mods. Biblioteca faz varredura somente de leitura. Modpacks salva manifestos locais e exporta JSON, mas ainda não associa mods nem instala/importa pacotes; a UI informa a limitação.

## Validação desta revisão

- `npm run build`: passou (TypeScript estrito e Vite; assets e oito pesos de fontes empacotados localmente).
- `git diff --check`: passou.
- `cargo test --locked` no projeto completo: bloqueado antes da compilação do código por ausência de `gdk-3.0`/GTK 3 no ambiente Linux (`pkg-config`). Para contornar somente essa dependência ambiental, os testes de `essentials.rs` foram compilados num harness temporário sem Tauri; os cinco testes, incluindo prévia somente leitura do ZIP fornecido e exclusão de `gta_sa.exe`/`.pdb`, passaram. Isso não substitui os testes da aplicação Tauri nem o teste do inventário Rust da raiz.
- Não foram realizados testes de navegação em runtime, persistência da aplicação Tauri, criação de perfil, instalação de Essentials, inicialização de jogo, backup ou autoatualização neste ambiente. A compilação frontend não demonstra esses fluxos.
- O push desta revisão para `main` dispara o workflow Windows, que deve compilar o instalador assinado e publicar a release seguinte. A entrega só será considerada pronta após o Actions concluir com sucesso e os assets/manifesto ficarem disponíveis. O build frontend não valida runtime Tauri, jogo, perfis ou autoatualização.
