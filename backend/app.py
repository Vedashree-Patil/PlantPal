import io
import json
from pathlib import Path
from PIL import Image

import torch
import torch.nn as nn
from torchvision import models, transforms
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse, FileResponse

BASE_DIR = Path(__file__).resolve().parent
FRONTEND_DIR = BASE_DIR.parent / "frontend"
MODEL_PATH = BASE_DIR / "model" / "plantpal_resnet18_best.pth"
CLASS_NAMES_PATH = BASE_DIR / "model" / "class_names.json"
DISEASE_INFO_PATH = BASE_DIR / "disease_info.json"

app = FastAPI(
    title="PlantPal AI Backend API",
    description="Machine Learning REST API for Plant Disease Detection (PyTorch ResNet-18)",
    version="1.0.0"
)

# Enable CORS for all frontends (localhost:3000, localhost:5500, file://, etc.)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Device configuration (GPU if available, else CPU)
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
print(f"[Backend] Running inference on device: {device}")

# Load class mapping
with open(CLASS_NAMES_PATH, "r", encoding="utf-8") as f:
    class_names = json.load(f)

# Load curated disease & treatment information
with open(DISEASE_INFO_PATH, "r", encoding="utf-8") as f:
    disease_info = json.load(f)

# Load PyTorch model weights
checkpoint = torch.load(MODEL_PATH, map_location=device, weights_only=False)
num_classes = checkpoint.get("num_classes", len(class_names))

model = models.resnet18(weights=None)
model.fc = nn.Linear(model.fc.in_features, num_classes)
model.load_state_dict(checkpoint["model_state_dict"])
model = model.to(device)
model.eval()
print(f"[Backend] Pretrained ResNet-18 model loaded successfully ({num_classes} classes).")

# Image preprocessing transform matching training setup
preprocess = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225]
    )
])


@app.get("/")
def root():
    return {
        "message": "PlantPal AI Backend API is running successfully!",
        "docs_url": "http://localhost:5000/docs",
        "health_check": "http://localhost:5000/health",
        "predict_endpoint": "POST http://localhost:5000/predict"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "device": str(device),
        "classes_count": len(class_names),
        "model": "ResNet18",
        "accuracy": "99.72%"
    }


@app.post("/predict")
async def predict_plant_disease(image: UploadFile = File(...)):
    """
    Accepts an uploaded leaf image file.
    Runs ResNet-18 inference and returns disease name, confidence score,
    pathology description, and treatment tips.
    """
    allowed_exts = ('.jpg', '.jpeg', '.png', '.webp', '.jfif', '.bmp', '.tiff')
    is_image = (image.content_type and image.content_type.startswith("image/")) or (image.filename and image.filename.lower().endswith(allowed_exts))
    if not is_image:
        raise HTTPException(
            status_code=400,
            detail="Invalid file type. Please upload a valid image file (JPG, PNG, or WEBP)."
        )

    try:
        contents = await image.read()
        pil_image = Image.open(io.BytesIO(contents)).convert("RGB")
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"Failed to read image: {str(e)}"
        )

    # Transform image for model input
    tensor = preprocess(pil_image).unsqueeze(0).to(device)

    # Perform real ResNet-18 inference
    with torch.no_grad():
        outputs = model(tensor)
        probabilities = torch.softmax(outputs, dim=1)
        conf_tensor, idx_tensor = torch.max(probabilities, dim=1)

    predicted_idx = str(idx_tensor.item())
    raw_class = class_names.get(predicted_idx, "Unknown")
    confidence_score = round(float(conf_tensor.item()) * 100.0, 2)

    print(f"\n[AI Model Inference] Received image: {image.filename} ({pil_image.size})")
    print(f" -> Predicted Class Index: {predicted_idx}")
    print(f" -> Predicted Label:       {raw_class}")
    print(f" -> Model Confidence:      {confidence_score}%\n")

    # Lookup details from disease knowledge base
    info = disease_info.get(raw_class, {})
    display_name = info.get("display_name", raw_class.replace("___", " - ").replace("_", " "))
    description = info.get(
        "description",
        "Plant analysis completed. Monitor leaf condition and adjust watering and sunlight as needed."
    )
    treatment = info.get(
        "treatment",
        [
            "Keep the plant comfortable and monitor its leaves for changes.",
            "Water at soil level and provide adequate indirect sunlight."
        ]
    )

    return JSONResponse(content={
        "disease": display_name,
        "confidence": confidence_score,
        "description": description,
        "treatment": treatment,
        "raw_class": raw_class
    })


# Frontend routing & static assets
if FRONTEND_DIR.exists():
    @app.get("/check-plant.html")
    def serve_check_plant():
        return FileResponse(FRONTEND_DIR / "check-plant.html")

    @app.get("/about.html")
    def serve_about():
        return FileResponse(FRONTEND_DIR / "about.html")

    @app.get("/plant-care.html")
    def serve_plant_care():
        return FileResponse(FRONTEND_DIR / "plant-care.html")

    @app.get("/contact.html")
    def serve_contact():
        return FileResponse(FRONTEND_DIR / "contact.html")

    app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")


if __name__ == "__main__":
    import uvicorn
    print("\n=======================================================")
    print("  🌿 PlantPal AI Backend Server")
    print("  API Base URL:  http://localhost:5000")
    print("  API Docs:      http://localhost:5000/docs")
    print("  Predict Route: POST http://localhost:5000/predict")
    print("=======================================================\n")
    uvicorn.run("app:app", host="0.0.0.0", port=5000, reload=False)
