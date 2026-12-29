@echo off
REM Jano Gym — Local PHP Server Launcher (Windows 7 32-bit compatible)
setlocal
cd /d "%~dp0"

set PORT=8080
set HOST=127.0.0.1
set URL=http://%HOST%:%PORT%/index.html?mode=php
set PHP_BIN=php

if exist "%~dp0php\php.exe" (
  set "PHP_BIN=%~dp0php\php.exe"
) else (
  where php >nul 2>&1
  if errorlevel 1 (
    echo [ERROR] PHP 7.4 runtime was not found in ".\php\php.exe" or PATH.
    pause
    exit /b 1
  )
)

REM Invalidate sessions from any previous launch (even if server is already running)
"%PHP_BIN%" "%~dp0api\bump-launch.php"

REM Avoid duplicate instance if server is already listening on PORT
netstat -ano | findstr ":%PORT% " | findstr "LISTENING" >nul 2>&1
if not errorlevel 1 (
  start "" "%URL%"
  exit /b 0
)

start "Jano Gym Server" /min "%PHP_BIN%" -S %HOST%:%PORT% "%~dp0router.php"

REM Wait briefly for port to listen (up to ~5 seconds)
for /l %%i in (1,1,5) do (
  netstat -ano | findstr ":%PORT% " | findstr "LISTENING" >nul 2>&1
  if not errorlevel 1 (
    start "" "%URL%"
    exit /b 0
  )
  ping -n 2 127.0.0.1 >nul
)

echo [ERROR] Local PHP server failed to start on %HOST%:%PORT%.
pause
exit /b 1
