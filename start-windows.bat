@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js LTS from https://nodejs.org and run this file again. & pause & exit /b 1)
if not exist node_modules call npm install
start "" cmd /c "timeout /t 8 >nul & start http://localhost:3000"
call npm run demo
pause
