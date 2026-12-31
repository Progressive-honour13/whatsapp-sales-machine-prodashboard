@echo off
title WSM Pro backup
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0wsm-backup.ps1"
echo.
pause
