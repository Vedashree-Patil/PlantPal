
import csv
from pathlib import Path
from PIL import Image

import torch
from torch.utils.data import Dataset, DataLoader
from torchvision import transforms

# Dataset paths
MANIFEST = Path("Data Preprocessing/dataset_splits/split_manifest.csv")

IMAGE_ROOT = (
    Path.home()
    / "Downloads"
    / "plant-images.zip"
    / "plantvillage dataset"
    / "color"
)

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
print("Using device:", device)

# Read manifest
with MANIFEST.open("r", encoding="utf-8-sig", newline="") as f:
    rows = list(csv.DictReader(f))

class_names = sorted(set(row["class_name"] for row in rows))
class_to_idx = {name: idx for idx, name in enumerate(class_names)}

print("Number of classes:", len(class_names))
print("Total images:", len(rows))

# Transformations
train_transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.RandomHorizontalFlip(),
    transforms.RandomRotation(10),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225]
    )
])

eval_transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225]
    )
])

class PlantDataset(Dataset):
    def __init__(self, rows, transform=None):
        self.rows = rows
        self.transform = transform

    def __len__(self):
        return len(self.rows)

    def __getitem__(self, index):
        row = self.rows[index]
        image_path = IMAGE_ROOT / row["relative_path"]

        with Image.open(image_path) as img:
            image = img.convert("RGB")

        label = class_to_idx[row["class_name"]]

        if self.transform:
            image = self.transform(image)

        return image, label

# Preserve existing splits
train_rows = [r for r in rows if r["split"] == "train"]
val_rows = [r for r in rows if r["split"] == "validation"]
test_rows = [r for r in rows if r["split"] == "test"]

train_dataset = PlantDataset(train_rows, train_transform)
val_dataset = PlantDataset(val_rows, eval_transform)
test_dataset = PlantDataset(test_rows, eval_transform)

# DataLoaders
train_loader = DataLoader(
    train_dataset, batch_size=32, shuffle=True, num_workers=0
)

val_loader = DataLoader(
    val_dataset, batch_size=32, shuffle=False, num_workers=0
)

test_loader = DataLoader(
    test_dataset, batch_size=32, shuffle=False, num_workers=0
)

# Test one batch
images, labels = next(iter(train_loader))

print("\nDATASET READY!")
print("Training images:", len(train_dataset))
print("Validation images:", len(val_dataset))
print("Test images:", len(test_dataset))
print("Image batch shape:", images.shape)
print("Label batch shape:", labels.shape)
print("Number of classes:", len(class_names))

print("\nSUCCESS: Dataset loaded into PyTorch!")
