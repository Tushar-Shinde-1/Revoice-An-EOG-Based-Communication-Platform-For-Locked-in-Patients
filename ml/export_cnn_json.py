"""
Exports trained EOG1DCNN weights (`ml/weights/eog_1d_cnn_best.pt`) with folded
BatchNorm parameters into `frontend/src/data/cnn_weights.json` for zero-latency
real-time browser classification (<2ms).
"""

import os
import json
import numpy as np
import torch
from train_1d_cnn import EOG1DCNN, CLASS_NAMES


def fuse_conv_bn(conv_w, conv_b, bn_w, bn_b, bn_mean, bn_var, eps=1e-5):
    scale = bn_w / torch.sqrt(bn_var + eps)
    w_fused = conv_w * scale.view(-1, 1, 1)
    b_base = conv_b if conv_b is not None else torch.zeros_like(bn_mean)
    b_fused = (b_base - bn_mean) * scale + bn_b
    return w_fused.detach().cpu().numpy().tolist(), b_fused.detach().cpu().numpy().tolist()


def main():
    weights_path = os.path.join("ml", "weights", "eog_1d_cnn_best.pt")
    out_path = os.path.join("frontend", "src", "data", "cnn_weights.json")

    model = EOG1DCNN(in_channels=2, num_classes=5, window_size=200)
    sd = torch.load(weights_path, map_location="cpu", weights_only=True)
    model.load_state_dict(sd)
    model.eval()

    # Fuse Conv1d + BatchNorm1d for all 3 blocks
    c1_w, c1_b = fuse_conv_bn(
        sd["conv1.0.weight"], sd["conv1.0.bias"],
        sd["conv1.1.weight"], sd["conv1.1.bias"], sd["conv1.1.running_mean"], sd["conv1.1.running_var"]
    )
    c2_w, c2_b = fuse_conv_bn(
        sd["conv2.0.weight"], sd["conv2.0.bias"],
        sd["conv2.1.weight"], sd["conv2.1.bias"], sd["conv2.1.running_mean"], sd["conv2.1.running_var"]
    )
    c3_w, c3_b = fuse_conv_bn(
        sd["conv3.0.weight"], sd["conv3.0.bias"],
        sd["conv3.1.weight"], sd["conv3.1.bias"], sd["conv3.1.running_mean"], sd["conv3.1.running_var"]
    )

    fc1_w = sd["classifier.2.weight"].detach().cpu().numpy().tolist()
    fc1_b = sd["classifier.2.bias"].detach().cpu().numpy().tolist()
    fc2_w = sd["classifier.5.weight"].detach().cpu().numpy().tolist()
    fc2_b = sd["classifier.5.bias"].detach().cpu().numpy().tolist()

    # Sanity verify folded Conv+BN against original PyTorch model on random input
    x_test = torch.randn(1, 2, 200)
    with torch.no_grad():
        ref = model(x_test)[0].numpy()

    bundle = {
        "modelName": "EOG1DCNN",
        "windowSize": 200,
        "classes": CLASS_NAMES,
        "conv1": {"weight": c1_w, "bias": c1_b, "stride": 2, "padding": 7},
        "conv2": {"weight": c2_w, "bias": c2_b, "stride": 1, "padding": 3},
        "conv3": {"weight": c3_w, "bias": c3_b, "stride": 1, "padding": 1},
        "fc1": {"weight": fc1_w, "bias": fc1_b},
        "fc2": {"weight": fc2_w, "bias": fc2_b},
        "verifyInput": x_test[0].numpy().tolist(),
        "verifyLogits": ref.tolist(),
    }

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(bundle, f)

    size_kb = os.path.getsize(out_path) / 1024.0
    print(f"Exported browser 1D CNN bundle -> {out_path} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
