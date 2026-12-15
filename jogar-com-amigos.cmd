@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Taverna das Lendas - link para os amigos

rem Abre a mesa em outra janela (se ainda não estiver aberta).
netstat -ano | findstr /R /C:"127.0.0.1:3211 .*LISTENING" >nul || start "Taverna das Lendas" cmd /c iniciar.cmd

echo.
echo  Abrindo um link na internet para os seus amigos (localhost.run, gratis, sem conta).
echo  O link e o endereco que termina em .lhr.life, mostrado logo abaixo.
echo  Mande esse link para eles. Voce continua usando http://127.0.0.1:3210
echo.
echo  O link muda cada vez que voce abre este arquivo. Feche esta janela para tirar a mesa da internet.
echo.

rem Espera o servidor subir.
:espera
netstat -ano | findstr /R /C:"127.0.0.1:3211 .*LISTENING" >nul || (timeout /t 1 >nul & goto espera)

ssh -o StrictHostKeyChecking=accept-new -o ServerAliveInterval=30 -o ExitOnForwardFailure=yes -R 80:127.0.0.1:3211 nokey@localhost.run
echo.
echo  O link caiu. Feche e abra este arquivo de novo para gerar outro.
pause
