@echo off
REM Jano Gym — Stop ONLY the Jano Gym Local PHP Server (Windows 7+ compatible)
setlocal
taskkill /FI "WINDOWTITLE eq Jano Gym Server*" /T /F >nul 2>&1
if errorlevel 1 (
  echo Jano Gym server is not currently running.
) else (
  echo Jano Gym server stopped successfully.
)
endlocal
