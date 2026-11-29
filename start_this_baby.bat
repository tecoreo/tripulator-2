@echo off
setlocal EnableDelayedExpansion
cd /d "%~dp0"

set "PORT=8080"
set "URL=http://127.0.0.1:%PORT%/"

if exist "dist\index.html" (
  set "ROOT=%~dp0dist"
) else if exist "index.html" (
  set "ROOT=%~dp0."
) else (
  echo Tripulator-2 has no page to serve yet.
  echo Expected dist\index.html or index.html in this folder.
  exit /b 1
)

powershell -NoProfile -Command "try { $c = New-Object System.Net.Sockets.TcpClient; $c.Connect('127.0.0.1', %PORT%); $c.Close(); exit 0 } catch { exit 1 }"
if %errorlevel%==0 (
  start "" "%URL%"
  exit /b 0
)

start "tripulator-2" /D "!ROOT!" cmd /k py -3 -m http.server %PORT% --bind 127.0.0.1
ping -n 2 127.0.0.1 >nul
start "" "%URL%"
exit /b 0
