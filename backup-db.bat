@echo off
REM Jano Gym — Safe SQLite Manual Backup (Windows 7+ compatible)
setlocal
cd /d "%~dp0"

set PHP_BIN=php
if exist "%~dp0php\php.exe" set "PHP_BIN=%~dp0php\php.exe"

set DEST=%~1
if "%DEST%"=="" set "DEST=%~dp0backups"
if not exist "%DEST%" mkdir "%DEST%"

"%PHP_BIN%" "%~dp0api\backup.php" "%DEST%"
pause
endlocal
