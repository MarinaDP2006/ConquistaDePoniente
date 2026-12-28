@echo off
rem Conquista de Poniente: instala lo que falte y abre el juego en el navegador.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Falta Node.js. Instala la version LTS desde https://nodejs.org y vuelve a abrir este archivo.
  pause
  exit /b 1
)
if not exist "node_modules\vite" (
  echo Instalando piezas. Solo pasa la primera vez.
  call npm.cmd install
  if errorlevel 1 (
    echo La instalacion ha fallado. Copia el texto de arriba para poder arreglarlo.
    pause
    exit /b 1
  )
)
echo.
echo El juego se abre en el navegador. Deja esta ventana abierta mientras juegas.
call npm.cmd run dev -- --open
pause
