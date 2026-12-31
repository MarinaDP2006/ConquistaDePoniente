; El asistente de Windows: una bienvenida con el dragón y nada que elegir. Se instala solo para quien lo abre.
!macro customWelcomePage
  !insertmacro MUI_PAGE_WELCOME
!macroend
!macro customInstallMode
  StrCpy $isForceCurrentInstall "1"
!macroend
