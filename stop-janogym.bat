@echo off
REM Jano Gym — Stop Local PHP Server (Windows 7+ compatible)
setlocal
taskkill /FI "WINDOWTITLE eq Jano Gym Server*" /F >nul 2>&1
taskkill /IM php.exe /F >nul 2>&1
echo Jano Gym local server stopped.
endlocal
