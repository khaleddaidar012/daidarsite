@echo off
setlocal
powershell.exe -NoProfile -STA -ExecutionPolicy Bypass -File "%~dp0Tunnel.ps1" -Connect
if errorlevel 1 pause
