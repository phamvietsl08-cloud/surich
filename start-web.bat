@echo off
title Surich English LMS
set "PATH=C:\Program Files\nodejs;%PATH%"
cd /d "%~dp0"
echo ==========================================
echo   Dang khoi dong Surich English LMS...
echo   Truy cap: http://localhost:3000
echo   (Giu cua so nay mo khi dang su dung)
echo ==========================================
start "" http://localhost:3000
npm.cmd run start -- -p 3000
pause
