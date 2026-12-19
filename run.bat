@echo off
chcp 65001 >nul
title B738 Lab web v1.5
cd /d "%~dp0"
rem Завершить старые экземпляры: иначе старый сервер останется на порту 8080,
rem а новый уйдёт на 8081, и в браузере откроется старый интерфейс.
taskkill /F /IM b738lab-web.exe >nul 2>&1
b738lab-web.exe %*
if errorlevel 1 pause
