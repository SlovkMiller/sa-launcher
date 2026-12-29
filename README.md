# SA Launcher

Launcher nativo para Windows do Grand Theft Auto: San Andreas. A interface é implementada em WPF/C# e não utiliza WebView, Electron, Tauri ou runtime de navegador.

## Requisitos

- Windows 10 ou 11 x64 para executar a aplicação.
- .NET 10 SDK para desenvolvimento/compilação. Os releases são autocontidos e não exigem instalação manual do runtime.
- NSIS para gerar o instalador Windows.

## Compilar

No Windows, a partir da raiz do repositório:

```powershell
dotnet build native/SA.Launcher.Native/SA.Launcher.Native.csproj -c Release
dotnet publish native/SA.Launcher.Native/SA.Launcher.Native.csproj -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -o publish
dotnet publish native/SA.Launcher.Updater/SA.Launcher.Updater.csproj -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -o updater-publish
```

O pipeline `.github/workflows/release.yml` executa a compilação em um runner Windows, gera o instalador NSIS e publica uma release para cada push em `main`. O manifesto `latest.json` aponta para o instalador e contém seu hash SHA-256.

## Recursos

- Interface WPF com navegação para Início, Instalação, Perfis, Explorar, Biblioteca, Modpacks e Configurações.
- Primeiro perfil Vanilla; criação, edição, duplicação, seleção e exclusão de perfis.
- Persistência local JSON em `%APPDATA%\com.salabs.launcher\launcher-state.json`; os modpacks usam armazenamento JSON local próprio.
- O estado JSON reaproveita o caminho e os nomes de campo da versão Tauri anterior, preservando pasta do jogo, perfis e preferências já salvos.
- Detecção de instalações em pastas Steam conhecidas e bibliotecas configuradas em `libraryfolders.vdf`; seleção manual de pasta também disponível.
- Aceita `gta_sa.exe`, `gta-sa.exe` e variações de caixa, hífen, sublinhado ou espaços equivalentes. Quando disponível, inicia o executável encontrado na pasta validada.
- Inicia o jogo com argumentos individuais e sem shell; a biblioteca de mods é somente leitura.
- Explorar abre fontes oficiais/comunitárias; Modpacks mantém coleções locais e exporta manifesto JSON.
- Verificação automática de atualizações pelo manifesto HTTPS do repositório; o launcher pede confirmação, confere o SHA-256, usa helper externo para aguardar o fechamento do processo, instala em modo silencioso e reinicia.
- Preferência de idioma PT-BR/English e opção de minimizar após iniciar o jogo.

## Limitações

- Explorar não instala mods nem simula resultados de APIs. A biblioteca não modifica arquivos do jogo.
- Modpacks são manifestos locais; não há instalação/transação de arquivos ZIP/RAR nem ativação automática por perfil.
- Modpacks que existiam somente no `localStorage` da versão Tauri antiga não são convertidos automaticamente.
- A detecção valida a pasta e nomes de executáveis, mas não valida licença, versão ou integridade do jogo. Arquivos do GTA não são distribuídos neste projeto.
- O instalador e `latest.json` são obtidos do GitHub por HTTPS e o cliente confere SHA-256. Esse hash não é uma assinatura independente: uma invasão das credenciais/release do repositório poderia substituir ambos; assinatura de manifesto/Authenticode ainda não está implementada.
- A geração de executáveis Windows em ambiente Linux é compilação cruzada. O teste visual, instalação e atualização devem ser verificados em uma máquina Windows antes de considerar um release validado.
