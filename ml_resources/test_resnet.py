
import torch
import torch.nn as nn
from torchvision import models
from tqdm import tqdm

from prepare_dataset import test_loader, class_names, device

# Load the saved checkpoint
print("Loading trained ResNet18 model...")

checkpoint = torch.load(
    "plantpal_resnet18_best.pth",
    map_location=device,
    weights_only=False
)

# Create the same ResNet18 architecture
model = models.resnet18(weights=None)
model.fc = nn.Linear(model.fc.in_features, checkpoint["num_classes"])

model.load_state_dict(checkpoint["model_state_dict"])
model = model.to(device)
model.eval()

criterion = nn.CrossEntropyLoss()

test_loss = 0.0
correct = 0
total = 0

print("\nEvaluating on test dataset...")
print("Device:", device)

with torch.no_grad():
    for images, labels in tqdm(test_loader):

        images = images.to(device)
        labels = labels.to(device)

        outputs = model(images)
        loss = criterion(outputs, labels)

        test_loss += loss.item() * images.size(0)

        _, predicted = torch.max(outputs, 1)

        total += labels.size(0)
        correct += (predicted == labels).sum().item()

# Calculate final metrics
average_loss = test_loss / total
accuracy = 100 * correct / total

print("\n========== FINAL TEST RESULTS ==========")
print("Total test images:", total)
print(f"Correct predictions: {correct}")
print(f"Incorrect predictions: {total - correct}")
print(f"Test Loss: {average_loss:.4f}")
print(f"Test Accuracy: {accuracy:.2f}%")
print("========================================")

