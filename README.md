# SA Launcher

Launcher desktop para Grand Theft Auto: San Andreas, com interface React/TypeScript em Tauri 2. No Windows, a UI usa WebView2; não usa Electron.

## Requisitos

Para executar, use Windows 10/11 com WebView2 Runtime. Para desenvolver e compilar, instale Node.js 20+, Rust estável/Cargo e os Microsoft C++ Build Tools.

## Desenvolvimento e build

```bash
npm ci
npm run tauri dev
npm run tauri build
```

O workflow `.github/workflows/release.yml` compila no runner Windows, gera instalador NSIS e assets de atualização assinados em cada push para `main`. O updater Tauri verifica a assinatura com a chave pública embutida na configuração; a chave privada fica somente no secret do GitHub Actions.

## Recursos

- Início, Instalação, Perfis, Explorar, Biblioteca, Modpacks e Configurações.
- Perfil Vanilla inicial; criação, edição, duplicação, seleção e remoção de perfis.
- Estado local JSON em `%APPDATA%\com.salabs.launcher\launcher-state.json`, com perfis, pasta do jogo e preferências.
- Detecção de bibliotecas Steam conhecidas e de `libraryfolders.vdf`, validação de pasta manual e execução do GTA.
- Reconhece `gta-sa.exe`, `gta_sa.exe`, `gtasanandreas.exe` e variações de caixa/separadores. Inicia o executável localizado na pasta selecionada, sem usar shell.
- Biblioteca somente leitura para mods já presentes; Explorar abre fontes da comunidade; Modpacks exporta manifesto JSON local.
- Atualizações do app através do updater assinado do Tauri.

## Limitações

Explorar não instala mods nem consulta resultados de APIs; a biblioteca não altera arquivos do jogo. Modpacks são manifestos locais e não instalam ZIP/RAR nem ativam conteúdo por perfil. A validação confirma somente pasta e executável, não licença, versão ou integridade do jogo. Arquivos do GTA não fazem parte deste projeto.
