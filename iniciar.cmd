@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Taverna das Lendas
set "ORIGEM=%USERPROFILE%\Documents\ChatGPT\Projeto Darkus\mesa-darkus"

rem Na primeira vez, traz as bibliotecas da pasta antiga ou instala pelo npm.
if not exist "node_modules\three" (
  if exist "%ORIGEM%\node_modules\three" (
    echo Copiando as bibliotecas da pasta antiga. Isso acontece so uma vez...
    robocopy "%ORIGEM%\node_modules" "node_modules" /E /NFL /NDL /NJH /NJS /NP >nul
  ) else (
    echo Instalando as bibliotecas pelo npm...
    call npm install
  )
)

rem A IA local tem 2,6 GB. Em vez de copiar, cria um atalho de pasta para a original.
if not exist "ia" if exist "%ORIGEM%\ia" (
  echo Ligando a pasta da IA local...
  mklink /J "ia" "%ORIGEM%\ia" >nul
)

node server.cjs
pause
