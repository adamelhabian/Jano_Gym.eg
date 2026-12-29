@echo off
REM Jano Gym — Local PHP Server Launcher (Windows 7+ compatible)
setlocal
cd /d "%~dp0"

set PORT=8080
set HOST=127.0.0.1

where php >nul 2>&1
if errorlevel 1 (
  echo [ERROR] PHP runtime was not found in PATH.
  echo Install PHP 7.4 x86 (Windows 7 32-bit) and add it to PATH.
  pause
  exit /b 1
)

start "Jano Gym Server" /min php -S %HOST%:%PORT% router.php
ping -n 2 127.0.0.1 >nul
start "" http://%HOST%:%PORT%/index.html?mode=php
endlocal
