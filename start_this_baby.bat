@echo off
setlocal EnableDelayedExpansion
cd /d "%~dp0"

set "PORT=8080"
set "URL=http://127.0.0.1:%PORT%/"

if not exist "dist\index.html" (
  echo dist\index.html is missing.
  echo Build the lab first. This script serves dist\ only and does not run Vite.
  exit /b 1
)

set "ROOT=%~dp0dist"

powershell -NoProfile -Command "try { $c = New-Object System.Net.Sockets.TcpClient; $c.Connect('127.0.0.1', %PORT%); $c.Close(); exit 0 } catch { exit 1 }"
if %errorlevel%==0 (
  start "" "%URL%"
  exit /b 0
)

start "tripulator-2" /D "!ROOT!" cmd /k py -3 -m http.server %PORT% --bind 127.0.0.1
ping -n 2 127.0.0.1 >nul
start "" "%URL%"
exit /b 0
