"""
Add-on ONNX exporter & report generator for the trained EOG1DCNN weights.
Reads `ml/weights/eog_1d_cnn_best.pt` and evaluates it on the same deterministic
test split of `ml/data/synthetic_eog_dataset.json`, exporting:
  - ml/weights/eog_1d_cnn.onnx
  - ml/weights/cnn_report.json
"""

import os
import json
import numpy as np
import torch
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, confusion_matrix, accuracy_score
from train_1d_cnn import EOG1DCNN, CLASS_NAMES, LABEL_MAP, normalize_signal


def main():
    dataset_path = os.path.join("ml", "data", "synthetic_eog_dataset.json")
    weights_path = os.path.join("ml", "weights", "eog_1d_cnn_best.pt")
    onnx_path = os.path.join("ml", "weights", "eog_1d_cnn.onnx")
    report_path = os.path.join("ml", "weights", "cnn_report.json")

    with open(dataset_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    X_list, y_list = [], []
    for s in data["samples"]:
        norm = normalize_signal(s["horizontal"], s["vertical"], target_len=200)
        X_list.append(norm)
        y_list.append(LABEL_MAP[s["label"]])

    X = np.array(X_list)
    y = np.array(y_list)
    _, X_test, _, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

    model = EOG1DCNN(in_channels=2, num_classes=5, window_size=200)
    model.load_state_dict(torch.load(weights_path, map_location="cpu", weights_only=True))
    model.eval()

    with torch.no_grad():
        logits = model(torch.tensor(X_test, dtype=torch.float32))
        preds = torch.argmax(logits, dim=1).numpy()

    acc = float(accuracy_score(y_test, preds))
    cls_rep = classification_report(y_test, preds, target_names=CLASS_NAMES, digits=4, output_dict=True)
    cm = confusion_matrix(y_test, preds).tolist()

    dummy_input = torch.randn(1, 2, 200)
    torch.onnx.export(
        model,
        dummy_input,
        onnx_path,
        export_params=True,
        opset_version=14,
        dynamo=False,
        input_names=["eog_signal"],
        output_names=["command_probabilities"],
        dynamic_axes={"eog_signal": {0: "batch_size"}, "command_probabilities": {0: "batch_size"}},
    )

    report = {
        "model": "EOG1DCNN",
        "totalSamples": int(len(X)),
        "testSamples": int(len(X_test)),
        "accuracy": round(acc, 4),
        "classes": CLASS_NAMES,
        "confusionMatrix": cm,
        "classificationReport": cls_rep,
        "weightsPath": weights_path,
        "onnxPath": onnx_path,
    }
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)

    print(f"Exported ONNX: {onnx_path}")
    print(f"Saved CNN report: {report_path} (Test Accuracy: {acc*100:.2f}%)")


if __name__ == "__main__":
    main()
