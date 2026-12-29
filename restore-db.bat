@echo off
REM Jano Gym — Safe SQLite Manual Restore (Windows 7+ compatible)
setlocal
cd /d "%~dp0"

set PHP_BIN=php
if exist "%~dp0php\php.exe" set "PHP_BIN=%~dp0php\php.exe"

set BACKUP_FILE=%~1
if "%BACKUP_FILE%"=="" (
  set /p BACKUP_FILE=Enter full path to backup .sqlite file: 
)
if "%BACKUP_FILE%"=="" (
  echo [ERROR] No backup file provided.
  pause
  exit /b 1
)

echo Stopping Jano Gym server before restore...
call "%~dp0stop-janogym.bat"

"%PHP_BIN%" "%~dp0api\restore.php" "%BACKUP_FILE%"
pause
endlocal
