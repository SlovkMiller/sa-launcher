# Auditoria e notas de implementação — SA Launcher

Data da inspeção: 2026-12-29. Repositório auditado: `MarlonMotamiller/sa-launcher`, HEAD `304de00`, tag `v0.1.8`.

## Releases oficiais consultadas

- Releases: https://github.com/MarlonMotamiller/sa-launcher/releases
- GitHub Releases API: https://api.github.com/repos/MarlonMotamiller/sa-launcher/releases
- A release estável mais recente na consulta era `v0.1.8`, publicada em 2026-12-29. A nota visível descrevia uma versão React/Tauri nativa para desktop com atualização assinada; não havia changelog detalhado para essa release. Commits não devem ser tratados como releases.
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
- Por orientação explícita do proprietário, não utilizar fotografias reais de Los Angeles nem screenshots de GTA V. O SVG existente `src/assets/san-andreas-skyline.svg` foi mantido como ilustração de projeto e não é descrito como captura de jogo.
- Até que o proprietário forneça uma captura própria/licenciada ou uma licença reutilizável seja comprovada, a interface deve continuar sem incorporar screenshots externos não autorizados.

## Estado técnico de baseline

- `npm ci --ignore-scripts` e `npm run build` passaram inicialmente.
- `cargo check --locked` não conseguiu chegar à validação do código: o ambiente de build Linux carece do pacote de sistema GTK `gdk-3.0` requerido por GDK/Tauri. Isso é uma limitação do ambiente, não evidência de erro Rust.
