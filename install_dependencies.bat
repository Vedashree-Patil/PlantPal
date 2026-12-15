@echo off
title Install PlantPal Dependencies
cd /d "%~dp0backend"
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
pause
