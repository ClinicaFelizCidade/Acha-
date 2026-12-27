@echo off
cd /d "%~dp0"
node -e "if(Number(process.versions.node.split('.')[0])<24) process.exit(1)" || (echo Instale Node.js 24 em nodejs.org && pause && exit /b 1)
if not exist node_modules\.package-lock.json call npm ci --omit=dev
if errorlevel 1 (pause && exit /b 1)
echo Abra http://127.0.0.1:3000 no navegador
node server.mjs
pause
