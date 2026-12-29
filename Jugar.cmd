@echo off
setlocal
title Conquista Westerros - Lanzador local
cd /d "%~dp0"

echo.
echo  ============================================
echo       CONQUISTA DE PONIENTE
echo       Preparando el mundo local...
echo  ============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo ERROR: Falta Node.js.
  echo Instala Node.js 20.19 o posterior y vuelve a abrir Jugar.cmd.
  echo https://nodejs.org/
  pause
  exit /b 1
)

for /f "tokens=1,2 delims=." %%A in ('node -p "process.versions.node"') do (
  set NODE_MAJOR=%%A
  set NODE_MINOR=%%B
)
if %NODE_MAJOR% LSS 20 goto version_error
if %NODE_MAJOR% EQU 20 if %NODE_MINOR% LSS 19 goto version_error

where npm >nul 2>nul
if errorlevel 1 (
  echo ERROR: No se encuentra npm. Reinstala Node.js incluyendo npm.
  pause
  exit /b 1
)

if not exist "node_modules\vite" (
  echo Instalando dependencias del proyecto. Solo sera necesario la primera vez.
  call npm.cmd ci
  if errorlevel 1 (
    echo.
    echo ERROR: No se pudieron instalar las dependencias.
    pause
    exit /b 1
  )
)

if not exist "data\saves" mkdir "data\saves"

echo Iniciando el servidor local de partidas...
start "Westerros - servidor local" /D "%~dp0" cmd /k "set PORT=10000 && set HOST=127.0.0.1 && set SAVE_DIR=data/saves && npm.cmd start"

timeout /t 2 /nobreak >nul

echo Iniciando la web local...
start "Westerros - juego local" /D "%~dp0" cmd /k "npm.cmd run dev -- --host 127.0.0.1 --open"

echo.
echo El juego se abrira en el navegador.
echo No cierres las ventanas del servidor ni de Vite mientras juegas.
echo Direccion local: http://localhost:5173/
echo En tu red local tambien podras usar la IP de este ordenador con el puerto 5173.
echo.
exit /b 0

:version_error
echo ERROR: Tu version de Node.js es %NODE_MAJOR%.%NODE_MINOR%.
echo Se necesita Node.js 20.19 o posterior.
echo Actualiza Node.js y vuelve a abrir Jugar.cmd.
pause
exit /b 1
