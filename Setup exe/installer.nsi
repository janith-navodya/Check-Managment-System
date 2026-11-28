; ============================================================
;  SCMTS POS System – Windows Installer Script
;  Built with NSIS (Nullsoft Scriptable Install System)
; ============================================================

!include "MUI2.nsh"   ; Modern UI 2 – gives the nice wizard look

;----- App Info -----
!define APP_NAME        "SCMTS POS System"
!define APP_VERSION     "1.0.0"
!define APP_PUBLISHER   "SCMTS"
!define APP_EXE         "Launch SCMTS POS.vbs"
!define APP_SERVER      "scmts-backend.exe"
!define APP_REGKEY      "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APP_NAME}"

;----- Output -----
Name              "${APP_NAME} ${APP_VERSION}"
OutFile           "SCMTS_POS_Installer.exe"
InstallDir        "$PROGRAMFILES\${APP_NAME}"
InstallDirRegKey  HKLM "${APP_REGKEY}" "InstallLocation"
RequestExecutionLevel admin

;----- MUI Settings (Modern Wizard UI) -----
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE   "Welcome to ${APP_NAME} Setup"
!define MUI_WELCOMEPAGE_TEXT    "This wizard will guide you through the installation of ${APP_NAME} version ${APP_VERSION}.$\r$\n$\r$\n------------------------------------------------------------$\r$\nSYSTEM REQUIREMENTS & NOTES:$\r$\n$\r$\n* STANDALONE RUNTIME: The system operates completely standalone. Node.js server and SQLite database engine are fully embedded. No external software or database servers need to be installed manually.$\r$\n$\r$\n* WEB BROWSER: A modern browser (such as Google Chrome, Microsoft Edge, or Mozilla Firefox) is recommended for the best user experience.$\r$\n$\r$\nClick Next to continue."
!define MUI_FINISHPAGE_RUN      "$INSTDIR\${APP_EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "Launch ${APP_NAME} now"
!define MUI_FINISHPAGE_SHOWREADME ""

;----- Pages -----
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "English"

; ============================================================
;  INSTALL SECTION
; ============================================================
Section "Install" SecInstall

    ; ----- Kill running backend server to prevent file locking -----
    nsExec::Exec 'taskkill /f /im "scmts-backend.exe"'
    Sleep 1000

    SetOutPath "$INSTDIR"

    ; ----- Copy all application files from release folder -----
    File /r "release\*.*"

    ; ----- Create Desktop Shortcut (points to launcher) -----
    CreateShortCut "$DESKTOP\${APP_NAME}.lnk" "$INSTDIR\${APP_EXE}" "" "$INSTDIR\app_icon.ico" 0
    
    ; ----- Create Start Menu Shortcuts -----
    CreateDirectory "$SMPROGRAMS\${APP_NAME}"
    CreateShortCut "$SMPROGRAMS\${APP_NAME}\${APP_NAME}.lnk" "$INSTDIR\${APP_EXE}" "" "$INSTDIR\app_icon.ico" 0
    CreateShortCut "$SMPROGRAMS\${APP_NAME}\Uninstall ${APP_NAME}.lnk" "$INSTDIR\Uninstall.exe"

    ; ----- Write Uninstaller -----
    WriteUninstaller "$INSTDIR\Uninstall.exe"

    ; ----- Register in Windows Add/Remove Programs -----
    WriteRegStr   HKLM "${APP_REGKEY}" "DisplayName"      "${APP_NAME}"
    WriteRegStr   HKLM "${APP_REGKEY}" "DisplayVersion"   "${APP_VERSION}"
    WriteRegStr   HKLM "${APP_REGKEY}" "Publisher"        "${APP_PUBLISHER}"
    WriteRegStr   HKLM "${APP_REGKEY}" "InstallLocation"  "$INSTDIR"
    WriteRegStr   HKLM "${APP_REGKEY}" "UninstallString"  '"$INSTDIR\Uninstall.exe"'
    WriteRegDWORD HKLM "${APP_REGKEY}" "NoModify"         1
    WriteRegDWORD HKLM "${APP_REGKEY}" "NoRepair"         1

    ; ----- Auto-start the server on Windows login (optional) -----
    ; WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "${APP_NAME}" '"$INSTDIR\${APP_EXE}"'

SectionEnd

; ============================================================
;  UNINSTALL SECTION
; ============================================================
Section "Uninstall"

    ; Remove shortcuts
    Delete "$DESKTOP\${APP_NAME}.lnk"
    Delete "$SMPROGRAMS\${APP_NAME}\${APP_NAME}.lnk"
    Delete "$SMPROGRAMS\${APP_NAME}\Uninstall ${APP_NAME}.lnk"
    RMDir  "$SMPROGRAMS\${APP_NAME}"

    ; Remove installed files
    RMDir /r "$INSTDIR"

    ; Remove registry entries
    DeleteRegKey HKLM "${APP_REGKEY}"

SectionEnd
; ============================================================
;  END OF SCRIPT
; ============================================================
