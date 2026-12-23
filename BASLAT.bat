@echo off
chcp 65001 >nul
title Cizbot
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js bulunamadi. https://nodejs.org adresinden kur, sonra tekrar dene.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Ilk kurulum yapiliyor, internet gerekli...
  call npm install --omit=dev
  if errorlevel 1 (
    echo Kurulum tamamlanamadi. Internet baglantini kontrol et.
    pause
    exit /b 1
  )
)
start "" cmd /c "timeout /t 2 >nul & start http://localhost:3000"
node server/index.js
pause
