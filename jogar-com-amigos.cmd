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
netstat -ano | findstr /R /C:"127.0.0.1:3211 .*LISTENING" >nul || (ping -n 2 127.0.0.1 >nul & goto espera)

rem Mostra a saída do túnel e, quando o link aparece, visita-o uma vez: assim o botão Convite da mesa já usa o link da internet.
powershell -NoProfile -ExecutionPolicy Bypass -Command "$feito=$false; ssh -T -o StrictHostKeyChecking=accept-new -o ServerAliveInterval=30 -o ExitOnForwardFailure=yes -R 80:127.0.0.1:3211 nokey@localhost.run | ForEach-Object { $_; if(-not $feito -and \"$_\" -match 'https://[a-z0-9.-]+\.lhr\.life'){ $feito=$true; $link=$Matches[0]; Write-Host ''; Write-Host ('  LINK PARA OS AMIGOS: '+$link) -ForegroundColor Green; Write-Host ''; try{ Invoke-WebRequest $link -UseBasicParsing -TimeoutSec 20 | Out-Null }catch{} } }"
echo.
echo  O link caiu. Feche e abra este arquivo de novo para gerar outro.
pause
