Unicode true
RequestExecutionLevel user
SilentInstall normal
SilentUninstall normal
Name "SA Launcher"
OutFile "${OUTPUT_DIR}\SA-Launcher-Setup-Windows-x64.exe"
InstallDir "$LOCALAPPDATA\Programs\SA Launcher"
ShowInstDetails nevershow
ShowUninstDetails nevershow

!define MUI_ICON "${SOURCE_DIR}\native\SA.Launcher.Native\Assets\sa-launcher.ico"
!define MUI_UNICON "${SOURCE_DIR}\native\SA.Launcher.Native\Assets\sa-launcher.ico"
!include "MUI2.nsh"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "PortugueseBR"
!insertmacro MUI_LANGUAGE "English"

Section "SA Launcher" SEC_MAIN
  SetOutPath "$INSTDIR"
  SetOverwrite on
  File "${PUBLISH_DIR}\SA Launcher.exe"
  File "${PUBLISH_DIR}\SA Launcher Updater.exe"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateDirectory "$SMPROGRAMS\SA Launcher"
  CreateShortcut "$SMPROGRAMS\SA Launcher\SA Launcher.lnk" "$INSTDIR\SA Launcher.exe" "" "$INSTDIR\SA Launcher.exe" 0
  CreateShortcut "$DESKTOP\SA Launcher.lnk" "$INSTDIR\SA Launcher.exe" "" "$INSTDIR\SA Launcher.exe" 0
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP\SA Launcher.lnk"
  Delete "$SMPROGRAMS\SA Launcher\SA Launcher.lnk"
  RMDir "$SMPROGRAMS\SA Launcher"
  Delete "$INSTDIR\SA Launcher.exe"
  Delete "$INSTDIR\SA Launcher Updater.exe"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
