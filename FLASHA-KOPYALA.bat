@echo off
title Cizbot - Flash bellege kopyala
setlocal
set "KAYNAK=%~dp0"
set "KAYNAK=%KAYNAK:~0,-1%"

if not exist "%KAYNAK%\node_modules\compression" (
  echo Once BASLAT.bat dosyasini bir kez calistir, sonra tekrar dene.
  pause
  exit /b 1
)
set "NODEYOLU="
for /f "delims=" %%i in ('node -p process.execPath') do set "NODEYOLU=%%i"
if not defined NODEYOLU (
  echo Bu bilgisayarda Node.js bulunamadi.
  pause
  exit /b 1
)

set "HARF="
set /p "HARF=Flash bellegin harfi nedir? (ornek: E) "
if not defined HARF exit /b 1
set "HARF=%HARF:~0,1%"
if not exist "%HARF%:\" (
  echo %HARF%: surucusu bulunamadi.
  pause
  exit /b 1
)
set "HEDEF=%HARF%:\cizbot"

echo Kopyalaniyor, birkac dakika surebilir...
robocopy "%KAYNAK%" "%HEDEF%" /E /R:1 /W:1 /NFL /NDL /NJH /NJS /NP /XD "%KAYNAK%\.git" "%KAYNAK%\data" "%KAYNAK%\mobil" "%KAYNAK%\training"
if errorlevel 8 goto hata
if not exist "%HEDEF%\tasinabilir" mkdir "%HEDEF%\tasinabilir"
copy /y "%NODEYOLU%" "%HEDEF%\tasinabilir\node.exe" >nul
if errorlevel 1 goto hata

echo.
echo Tamam! Okulda %HEDEF% klasorunu masaustune kopyala ve icindeki BASLAT.bat dosyasini ac.
pause
exit /b 0

:hata
echo Kopyalama tamamlanamadi. Flash bellekte en az 200 MB bos yer oldugundan emin ol.
pause
exit /b 1
