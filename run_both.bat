@echo off
title PlantPal - Full Stack AI Plant Disease Detection
cd /d "%~dp0backend"
echo Starting PlantPal. Open http://localhost:5000 in your browser.
echo First install dependencies with: python -m pip install -r requirements.txt
python app.py
pause
