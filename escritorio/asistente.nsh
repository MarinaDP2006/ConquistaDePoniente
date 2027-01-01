; El asistente de Windows: una bienvenida con el dragón y nada que elegir. Se instala solo para quien lo abre.
!macro customWelcomePage
  !insertmacro MUI_PAGE_WELCOME
!macroend
!macro customInstallMode
  StrCpy $isForceCurrentInstall "1"
!macroend
; En portátiles con dos tarjetas Windows elige la floja si nadie le dice nada: se le pide la buena solo para este juego (es lo mismo que Configuración > Pantalla > Gráficos). Al desinstalar se quita.
!macro customInstall
  WriteRegStr HKCU "Software\Microsoft\DirectX\UserGpuPreferences" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" "GpuPreference=2;"
!macroend
!macro customUnInstall
  DeleteRegValue HKCU "Software\Microsoft\DirectX\UserGpuPreferences" "$INSTDIR\${APP_EXECUTABLE_FILENAME}"
!macroend
