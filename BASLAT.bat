@echo off
title Cizbot
cd /d "%~dp0"
set ADRES=http://localhost:3000/%1

rem Flash bellekteki kopya kendi Node.js dosyasini yaninda tasir
set "NODE=node"
if exist "%~dp0tasinabilir\node.exe" set "NODE=%~dp0tasinabilir\node.exe"

"%NODE%" -v >nul 2>nul
if errorlevel 1 (
  echo Node.js bulunamadi. https://nodejs.org adresinden kur, sonra tekrar dene.
  pause
  exit /b 1
)
if not exist node_modules\compression (
  echo Ilk kurulum yapiliyor, internet gerekli...
  call npm install --omit=dev
  if errorlevel 1 (
    echo Kurulum tamamlanamadi. Internet baglantini kontrol et.
    pause
    exit /b 1
  )
)

curl -s -o nul http://localhost:3000/saglik
if errorlevel 1 start "Cizbot Sunucu - kapatirsan oyun durur" /min "%NODE%" server/index.js

set SAYAC=0
:bekle
curl -s -o nul http://localhost:3000/saglik
if not errorlevel 1 goto ac
set /a SAYAC+=1
if %SAYAC% geq 20 (
  echo Sunucu acilmadi. Bu klasorde "npm start" yazip hatayi oku.
  pause
  exit /b 1
)
timeout /t 1 /nobreak >nul
goto bekle

:ac
rem Oyun, adres cubugu olmayan kendi penceresinde acilir
reg query "HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe" >nul 2>nul
if not errorlevel 1 (
  start "" msedge --app=%ADRES% --start-fullscreen --autoplay-policy=no-user-gesture-required
  exit /b 0
)
reg query "HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe" >nul 2>nul
if not errorlevel 1 (
  start "" chrome --app=%ADRES% --start-fullscreen --autoplay-policy=no-user-gesture-required
  exit /b 0
)
start "" %ADRES%
