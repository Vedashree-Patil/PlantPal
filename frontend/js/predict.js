(() => {
  const API_URL = (window.location.protocol.startsWith("http"))
    ? `${window.location.protocol}//${window.location.hostname}:5000/predict`
    : "http://localhost:5000/predict";
  const MAX_FILE_SIZE = 25 * 1024 * 1024; // Allow up to 25 MB
  const allowedExtensions = /\.(jpe?g|png|webp|jfif|bmp|gif|tiff?)$/i;
  const form = document.querySelector("#upload-form");
  if (!form) return;

  const fileInput = document.querySelector("#image-input");
  const dropZone = document.querySelector("#drop-zone");
  const previewPanel = document.querySelector("#preview-panel");
  const previewImage = document.querySelector("#image-preview");
  const previewName = document.querySelector("#preview-name");
  const previewSize = document.querySelector("#preview-size");
  const analyzeButton = document.querySelector("#analyze-button");
  const uploadError = document.querySelector("#upload-error");
  const analysisError = document.querySelector("#analysis-error");
  const loadingState = document.querySelector("#loading-state");
  const resultsSection = document.querySelector("#results-section");
  let selectedFile = null;
  let previewUrl = null;

  const showUploadError = (message) => {
    uploadError.textContent = message;
    if (message) console.warn("Upload validation issue:", message);
  };

  const clearPreview = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    selectedFile = null;
    previewImage.removeAttribute("src");
    previewPanel.hidden = true;
    analyzeButton.disabled = true;
    fileInput.value = "";
  };

  const selectFile = (file) => {
    showUploadError("");
    analysisError.hidden = true;
    if (!file) return;

    // Check if it's an image either by MIME or extension
    const isImageMime = file.type && file.type.startsWith("image/");
    const isImageExt = allowedExtensions.test(file.name);

    if (!isImageMime && !isImageExt) {
      clearPreview();
      showUploadError("Please choose an image file (JPG, PNG, or WEBP).");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      clearPreview();
      showUploadError("That image is too large. Please choose a file under 25 MB.");
      return;
    }
    if (file.size === 0) {
      clearPreview();
      showUploadError("This image file is empty. Please choose another one.");
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    selectedFile = file;
    previewUrl = URL.createObjectURL(file);
    previewImage.src = previewUrl;
    previewName.textContent = file.name;
    previewSize.textContent = `${(file.size / (1024 * 1024)).toFixed(2)} MB`;
    previewPanel.hidden = false;
    analyzeButton.disabled = false;
    console.log("Image selected successfully:", file.name, file.type, file.size);
  };

  fileInput.addEventListener("change", () => selectFile(fileInput.files?.[0]));

  // Ensure clicking the dropzone or "Choose file" triggers file selector reliably
  dropZone.addEventListener("click", (event) => {
    // If the click did not naturally trigger fileInput
    if (event.target !== fileInput) {
      fileInput.click();
    }
  });
  dropZone.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      fileInput.click();
    }
  });
  ["dragenter", "dragover"].forEach((eventName) => {
    dropZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      dropZone.classList.add("drag-over");
    });
  });
  ["dragleave", "drop"].forEach((eventName) => {
    dropZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      dropZone.classList.remove("drag-over");
    });
  });
  dropZone.addEventListener("drop", (event) => {
    selectFile(event.dataTransfer?.files?.[0]);
  });
  document.querySelector("#remove-image").addEventListener("click", () => {
    clearPreview();
    showUploadError("");
    fileInput.focus();
  });

  const createDemoPrediction = () => ({
    disease: "Tomato Early Blight",
    confidence: 96.8,
    description: "Early blight is a common fungal disease that can cause dark, target-like spots and yellowing on tomato leaves. Remove affected foliage and keep leaves dry to help slow its spread.",
    treatment: [
      "Remove infected leaves with clean shears.",
      "Use a copper-based fungicide as directed on its label.",
      "Ensure proper air circulation and water at the soil level."
    ]
  });

  const validatePrediction = (data) => {
    if (!data || typeof data.disease !== "string" || !data.disease.trim()) {
      throw new Error("The plant health service returned an invalid result. Please try again.");
    }
    if (typeof data.confidence !== "number" || !Number.isFinite(data.confidence) || data.confidence < 0 || data.confidence > 100) {
      throw new Error("The plant health service returned an invalid confidence score. Please try again.");
    }
    if (data.description !== undefined && typeof data.description !== "string") {
      throw new Error("The plant health service returned an invalid description. Please try again.");
    }
    if (data.treatment !== undefined && (!Array.isArray(data.treatment) || data.treatment.some((item) => typeof item !== "string"))) {
      throw new Error("The plant health service returned invalid treatment advice. Please try again.");
    }
    return {
      disease: data.disease.trim(),
      confidence: data.confidence,
      description: data.description || "No additional description was provided. Review the leaf and check with a local plant-care expert if you're unsure.",
      treatment: data.treatment?.length ? data.treatment : ["Keep the plant comfortable and monitor its leaves for changes."]
    };
  };

  const getPrediction = async (file) => {
    const body = new FormData();
    body.append("image", file);
    try {
      const response = await fetch(API_URL, { method: "POST", body });
      if (!response.ok) {
        throw new Error(`The plant health service returned an error (${response.status}). Please try again later.`);
      }
      let data;
      try {
        data = await response.json();
      } catch {
        throw new Error("The plant health service sent an unreadable response. Please try again.");
      }
      return { result: validatePrediction(data), isDemo: false };
    } catch (error) {
      if (error instanceof TypeError) {
        throw new Error("Backend AI Server is not reachable! Please make sure backend/app.py is running on http://localhost:5000.");
      }
      throw error;
    }
  };

  const createThumbnail = (file) => new Promise((resolve, reject) => {
    const image = new Image();
    const objectUrl = URL.createObjectURL(file);
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 320 / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.72));
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("The selected image could not be prepared for your recent checks."));
    };
    image.src = objectUrl;
  });

  const saveToHistory = async (file, label) => {
    const thumbnail = await createThumbnail(file);
    const existing = JSON.parse(localStorage.getItem("plantpal-history") || "[]");
    const history = Array.isArray(existing) ? existing : [];
    history.unshift({ image: thumbnail, label, date: new Date().toISOString() });
    localStorage.setItem("plantpal-history", JSON.stringify(history.slice(0, 3)));
  };

  const renderResults = (result, imageSrc, isDemo) => {
    const healthy = result.disease.toLowerCase().includes("healthy");
    const statusCard = document.querySelector("#result-status-card");
    const statusIcon = statusCard.querySelector(".result-status-icon i");
    statusCard.classList.toggle("is-unhealthy", !healthy);
    statusIcon.className = healthy ? "fa-solid fa-heart" : "fa-solid fa-triangle-exclamation";
    document.querySelector("#result-eyebrow").textContent = healthy ? "LOOKS LIKE A HAPPY LEAF" : "A LITTLE EXTRA CARE";
    document.querySelector("#result-title").textContent = healthy ? result.disease : `Disease detected: ${result.disease}`;
    document.querySelector("#result-confidence").textContent = `${result.confidence.toFixed(1)}%`;
    document.querySelector("#result-description").textContent = result.description;
    const treatmentList = document.querySelector("#treatment-list");
    treatmentList.replaceChildren();
    result.treatment.forEach((tip) => {
      const item = document.createElement("li");
      const check = document.createElement("span");
      check.className = "check-mark";
      check.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i>';
      const text = document.createElement("span");
      text.textContent = tip;
      item.append(check, text);
      treatmentList.append(item);
    });
    const resultImage = document.querySelector("#result-image");
    resultImage.src = imageSrc;
    resultImage.alt = `Analyzed leaf image for ${result.disease}`;
    document.querySelector("#demo-note").hidden = !isDemo;
    resultsSection.hidden = false;
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!selectedFile) {
      showUploadError("Choose a leaf image before starting your check.");
      return;
    }
    analyzeButton.disabled = true;
    loadingState.hidden = false;
    analysisError.hidden = true;
    resultsSection.hidden = true;
    const imageSrc = previewUrl;
    try {
      const { result, isDemo } = await getPrediction(selectedFile);
      renderResults(result, imageSrc, isDemo);
      try {
        await saveToHistory(selectedFile, result.disease);
      } catch (error) {
        console.warn("PlantPal could not save this check to recent history.", error);
      }
      resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (error) {
      analysisError.textContent = error instanceof Error ? error.message : "Something went wrong while checking your plant. Please try again.";
      analysisError.hidden = false;
    } finally {
      loadingState.hidden = true;
      analyzeButton.disabled = !selectedFile;
    }
  });

  document.querySelector("#reset-analysis").addEventListener("click", () => {
    resultsSection.hidden = true;
    clearPreview();
    showUploadError("");
    analysisError.hidden = true;
    fileInput.focus();
  });
})();
