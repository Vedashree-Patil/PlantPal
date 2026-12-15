# PlantPal — Full-Stack AI Plant Disease Detection

This combined project includes the website, FastAPI backend, trained ResNet-18 model, disease information, sample images, and ML handover/evaluation files.

## Requirements
- Windows 10/11 (the `.bat` launchers are for Windows)
- Python 3.10 or 3.11 recommended
- Internet connection for the first dependency installation

## Run (Windows)
1. Extract the ZIP completely.
2. Open the `PlantPal` folder.
3. Double-click `install_dependencies.bat` and wait for installation to finish. (PyTorch is a large download.)
4. Double-click `run_both.bat`.
5. Open **http://localhost:5000** in your browser. The API documentation is at **http://localhost:5000/docs**.

## Run from terminal
From the extracted `PlantPal` folder:

```powershell
cd backend
python -m pip install -r requirements.txt
python app.py
```

Then visit http://localhost:5000. Keep the terminal window open while using the site. Press Ctrl+C to stop the server.

## Project layout
- `backend/app.py` — FastAPI API and ResNet-18 inference
- `backend/model/` — trained model weights and class-index mapping
- `backend/disease_info.json` — disease descriptions and treatment guidance
- `frontend/` — website pages, CSS, JavaScript, and images
- `sample_disease_images/` — sample leaf images for testing
- `ml_resources/` — model documentation, evaluation report, confusion matrix, training history, and dataset/testing scripts from the ML handover

## Notes
- The frontend and backend are served together by the FastAPI app on port 5000; no separate frontend server is needed.
- Upload a supported leaf image on the Check Plant page to call the live `/predict` API.
- The model file is large. Do not move or rename `backend/model/plantpal_resnet18_best.pth` or `backend/model/class_names.json`.
- `ml_resources/prepare_dataset.py` is for retraining/evaluation workflows and expects the original dataset and split manifest paths described in that script. Those source datasets are not included in this ZIP.
- The three uploaded archives contain duplicate copies of much of the website/model. The integrated app from `PlantPal.zip` is retained as the canonical frontend/backend pairing; the handover's evaluation artifacts are included under `ml_resources/`.
