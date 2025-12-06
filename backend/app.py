import os
import io
from typing import Dict, List

import numpy as np
from PIL import Image

import torch
import torch.nn as nn
from torchvision import models, transforms

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

# ---------- CONFIG ----------
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
IMG_SIZE = 224
MODEL_DIR = "models"   # we will place .pth and class files here


# ---------- HELPERS ----------
def load_classes_for_stage(stage: int) -> List[str]:
    """
    Try loading class names from either:
    - models/stage{stage}_classes.pt  (torch.save(list_of_classnames))
    - models/stage{stage}_classes.npy (np.save)
    """
    pt_path = os.path.join(MODEL_DIR, f"stage{stage}_classes.pt")
    npy_path = os.path.join(MODEL_DIR, f"stage{stage}_classes.npy")

    if os.path.exists(pt_path):
        classes = torch.load(pt_path)
        if isinstance(classes, (list, tuple)):
            return list(classes)
        return list(classes.tolist())

    if os.path.exists(npy_path):
        return np.load(npy_path, allow_pickle=True).tolist()

    raise FileNotFoundError(
        f"No class file found for stage {stage}. "
        f"Expected {pt_path} or {npy_path}"
    )


def build_resnet_for_infer(num_classes: int, ckpt_path: str) -> nn.Module:
    if not os.path.exists(ckpt_path):
        raise FileNotFoundError(f"Checkpoint not found: {ckpt_path}")

    model = models.resnet34(weights=None)
    model.fc = nn.Linear(model.fc.in_features, num_classes)

    ck = torch.load(ckpt_path, map_location=DEVICE)
    state = ck.get("model_state", ck) if isinstance(ck, dict) else ck
    model.load_state_dict(state, strict=False)

    model.eval()
    model.to(DEVICE)
    return model

def make_transform():
    return transforms.Compose([
        transforms.Resize((IMG_SIZE, IMG_SIZE)),
        transforms.ToTensor(),
        transforms.Normalize((0.485, 0.456, 0.406),
                             (0.229, 0.224, 0.225))
    ])


transform = make_transform()


def predict_one_stage(model: nn.Module, classes: List[str], img: Image.Image, top_k: int = 3):
    """
    Run a single ResNet model, return top-k labels + probabilities.
    """
    x = transform(img).unsqueeze(0).to(DEVICE)

    with torch.no_grad():
        logits = model(x)[0]
        probs = torch.softmax(logits, dim=0)

    # top-k indices
    topk_probs, topk_idx = torch.topk(probs, k=min(top_k, len(classes)))
    topk_probs = topk_probs.cpu().numpy()
    topk_idx = topk_idx.cpu().numpy()

    topk = []
    for p, i in zip(topk_probs, topk_idx):
        label = classes[int(i)] if int(i) < len(classes) else f"class_{int(i)}"
        topk.append({
            "label": label,
            "confidence": float(p)
        })

    # top-1
    best = topk[0]
    return best, topk


# ---------- LOAD ALL 3 STAGES ON STARTUP ----------
STAGE_CLASSES: Dict[int, List[str]] = {}
STAGE_MODELS: Dict[int, nn.Module] = {}

for s in (1, 2, 3):
    try:
        cls = load_classes_for_stage(s)
        ckpt_path = os.path.join(MODEL_DIR, f"stage{s}.pth")
        model = build_resnet_for_infer(len(cls), ckpt_path)
        STAGE_CLASSES[s] = cls
        STAGE_MODELS[s] = model
        print(f"[INFO] Stage{s} loaded: {len(cls)} classes, ckpt={ckpt_path}")
    except Exception as e:
        print(f"[WARN] Failed to load stage{s} on startup: {e}")


# ---------- FASTAPI APP ----------
app = FastAPI(title="Waste Classifier (3-stage ResNet)")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # for now allow all, can restrict later
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {
        "status": "ok",
        "message": "Waste Classifier API (3-stage ResNet)",
        "stages_loaded": {
            s: int(s in STAGE_MODELS) for s in (1, 2, 3)
        }
    }


@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    if not file:
        raise HTTPException(status_code=400, detail="No file uploaded")

    try:
        contents = await file.read()
        img = Image.open(io.BytesIO(contents)).convert("RGB")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid image: {e}")

    # run all 3 stages (if available)
    results = []
    final_label = "Unknown"

    for s in (1, 2, 3):
        model = STAGE_MODELS.get(s)
        classes = STAGE_CLASSES.get(s)
        if model is None or classes is None:
            results.append({
                "stage": s,
                "error": "stage_not_loaded"
            })
            continue

        best, topk = predict_one_stage(model, classes, img, top_k=3)
        results.append({
            "stage": s,
            "top1": best,
            "top3": topk
        })

        if s == 3:
            final_label = best["label"]

    return JSONResponse({
        "final_label": final_label,
        "stages": results
    })
