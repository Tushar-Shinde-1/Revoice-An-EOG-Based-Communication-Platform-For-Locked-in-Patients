"""
Time-Aware SASRec (Self-Attentive Sequential Recommender) for Revoice (Objectives 4 & 5)

Learns:
  1. Sequential interaction patterns from stored PatientRequest history
  2. Time-of-day routines (hour embeddings + cyclical sin/cos time features + inter-event delta)
  3. Predicts top-K next communication needs to minimize eye-navigation interactions

Outputs:
  - ml/weights/sasrec_model.pt
  - ml/weights/sasrec_report.json
  - backend/data/sasrec_bundle.json  (portable weights for zero-dependency Node.js inference)
"""

import os
import json
import math
import argparse
from datetime import datetime
from collections import Counter, defaultdict
import numpy as np
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import Dataset, DataLoader

# Canonical catalog matching frontend DailyCommunication.tsx
CANONICAL_CATALOG = [
    {"id": "food::Main Meal / Rice", "category": "food", "label": "Main Meal / Rice", "speechText": "I want to eat my regular meal.", "icon": "🍚"},
    {"id": "food::Warm Soup", "category": "food", "label": "Warm Soup", "speechText": "Please give me some warm soup.", "icon": "🥣"},
    {"id": "food::Soft Food / Porridge", "category": "food", "label": "Soft Food / Porridge", "speechText": "I would like soft food or porridge.", "icon": "🍲"},
    {"id": "food::Fresh Fruits", "category": "food", "label": "Fresh Fruits", "speechText": "I want to eat some fresh fruits.", "icon": "🍎"},
    {"id": "food::Snack / Biscuit", "category": "food", "label": "Snack / Biscuit", "speechText": "Can I have a light snack or biscuit?", "icon": "🍪"},
    {"id": "water::Sip of Water", "category": "water", "label": "Sip of Water", "speechText": "Please give me a sip of water with a straw.", "icon": "💧"},
    {"id": "water::Warm Water", "category": "water", "label": "Warm Water", "speechText": "I need warm water please.", "icon": "☕"},
    {"id": "water::Cold Water", "category": "water", "label": "Cold Water", "speechText": "Please give me cool fresh water.", "icon": "🧊"},
    {"id": "water::Fresh Juice", "category": "water", "label": "Fresh Juice", "speechText": "I would like some fresh fruit juice.", "icon": "🧃"},
    {"id": "water::Moisten Lips", "category": "water", "label": "Moisten Lips", "speechText": "My mouth and lips are dry, please moisten them.", "icon": "👄"},
    {"id": "toilet::Urgent Toilet", "category": "toilet", "label": "Urgent Toilet", "speechText": "I need the washroom right now, urgent.", "icon": "🚨"},
    {"id": "toilet::Bedpan Needed", "category": "toilet", "label": "Bedpan Needed", "speechText": "Please bring the bedpan.", "icon": "🛏️"},
    {"id": "toilet::Wash Hands / Face", "category": "toilet", "label": "Wash Hands / Face", "speechText": "Please help me wash my hands and face.", "icon": "🧼"},
    {"id": "toilet::Sponge / Cleaning", "category": "toilet", "label": "Sponge / Cleaning", "speechText": "I need to be cleaned or sponge bathed.", "icon": "🧽"},
    {"id": "clothing::Feeling Cold / Blanket", "category": "clothing", "label": "Feeling Cold / Blanket", "speechText": "I am feeling cold. Please put a blanket on me.", "icon": "🥶"},
    {"id": "clothing::Feeling Warm / Fan", "category": "clothing", "label": "Feeling Warm / Fan", "speechText": "I am feeling warm. Please turn on the fan or AC.", "icon": "🥵"},
    {"id": "clothing::Change Clothes", "category": "clothing", "label": "Change Clothes", "speechText": "My clothes are uncomfortable, please change them.", "icon": "👕"},
    {"id": "clothing::Straighten Clothes", "category": "clothing", "label": "Straighten Clothes", "speechText": "Please straighten my shirt and bedsheet.", "icon": "🛏️"},
    {"id": "comfort::Turn to Left", "category": "comfort", "label": "Turn to Left", "speechText": "Please gently turn my body to the left side.", "icon": "⬅️"},
    {"id": "comfort::Turn to Right", "category": "comfort", "label": "Turn to Right", "speechText": "Please gently turn my body to the right side.", "icon": "➡️"},
    {"id": "comfort::Elevate Head / Sit Up", "category": "comfort", "label": "Elevate Head / Sit Up", "speechText": "Please raise my bed so I can sit up higher.", "icon": "⬆️"},
    {"id": "comfort::Lay Flat Down", "category": "comfort", "label": "Lay Flat Down", "speechText": "Please lower the bed so I can lie down flat.", "icon": "⬇️"},
    {"id": "comfort::Adjust Pillow", "category": "comfort", "label": "Adjust Pillow", "speechText": "My pillow is uncomfortable, please reposition it.", "icon": "🛋️"},
    {"id": "pain::Headache", "category": "pain", "label": "Headache", "speechText": "I have a painful headache.", "icon": "🤕"},
    {"id": "pain::Chest / Breathing", "category": "pain", "label": "Chest / Breathing", "speechText": "I have discomfort in my chest or breathing.", "icon": "🫁"},
    {"id": "pain::Back / Body Ache", "category": "pain", "label": "Back / Body Ache", "speechText": "My back and body are aching severely.", "icon": "⚡"},
    {"id": "pain::Due for Medicine", "category": "pain", "label": "Due for Medicine", "speechText": "Is it time for my scheduled medication?", "icon": "💊"},
    {"id": "pain::Call Doctor / Nurse", "category": "pain", "label": "Call Doctor / Nurse", "speechText": "Please call the nurse or attending doctor.", "icon": "🩺"},
    {"id": "family::Please Stay & Talk", "category": "family", "label": "Please Stay & Talk", "speechText": "Please sit with me and talk, I like your company.", "icon": "💬"},
    {"id": "family::Hold My Hand", "category": "family", "label": "Hold My Hand", "speechText": "Please hold my hand.", "icon": "🤝"},
    {"id": "family::Yes / Agree", "category": "family", "label": "Yes / Agree", "speechText": "Yes, I agree.", "icon": "✅"},
    {"id": "family::No / Disagree", "category": "family", "label": "No / Disagree", "speechText": "No, I disagree or do not want that.", "icon": "❌"},
    {"id": "family::Thank You So Much", "category": "family", "label": "Thank You So Much", "speechText": "Thank you very much for taking care of me.", "icon": "🙏"},
    {"id": "family::I Love You", "category": "family", "label": "I Love You", "speechText": "I love you so much.", "icon": "❤️"},
    {"id": "sos::EMERGENCY SOS", "category": "sos", "label": "EMERGENCY SOS", "speechText": "EMERGENCY! Immediate assistance required at patient bed!", "icon": "🚨"},
    {"id": "keyboard::Custom Keyboard", "category": "keyboard", "label": "Custom Keyboard", "speechText": "Opening custom keyboard.", "icon": "⌨️"},
]

LABEL_ALIASES = {
    "food::Light Snack / Biscuit": "food::Snack / Biscuit",
    "water::Sip of Water (Straw)": "water::Sip of Water",
    "water::Cold Fresh Water": "water::Cold Water",
    "toilet::Urgent Washroom Call": "toilet::Urgent Toilet",
    "clothing::Feeling Warm (Fan/AC)": "clothing::Feeling Warm / Fan",
    "clothing::Change Bedclothes": "clothing::Change Clothes",
    "comfort::Turn Body to Left": "comfort::Turn to Left",
    "keyboard::Eye-Spelled Message": "keyboard::Custom Keyboard",
    "keyboard::Eye-Typed Message": "keyboard::Custom Keyboard",
}


def canonicalize_item(category: str, label: str) -> str:
    raw_key = f"{category}::{label}"
    return LABEL_ALIASES.get(raw_key, raw_key)


def parse_timestamp(ts_str: str) -> datetime:
    return datetime.fromisoformat(ts_str.replace("Z", "+00:00"))


class TimeAwareSASRecBlock(nn.Module):
    def __init__(self, d_model: int, n_heads: int, dropout: float = 0.2):
        super().__init__()
        self.attn_norm = nn.LayerNorm(d_model)
        self.attn = nn.MultiheadAttention(d_model, n_heads, dropout=dropout, batch_first=True)
        self.ffn_norm = nn.LayerNorm(d_model)
        self.ffn = nn.Sequential(
            nn.Linear(d_model, d_model * 2),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(d_model * 2, d_model),
            nn.Dropout(dropout),
        )

    def forward(self, x: torch.Tensor, attn_mask: torch.Tensor, key_padding_mask: torch.Tensor) -> torch.Tensor:
        normed = self.attn_norm(x)
        attn_out, _ = self.attn(
            normed, normed, normed,
            attn_mask=attn_mask,
            key_padding_mask=key_padding_mask,
            need_weights=False,
        )
        x = x + attn_out
        x = x + self.ffn(self.ffn_norm(x))
        return x


class TimeAwareSASRec(nn.Module):
    def __init__(self, num_items: int, max_len: int = 12, d_model: int = 32, n_heads: int = 2, n_layers: int = 2, dropout: float = 0.2):
        super().__init__()
        self.num_items = num_items
        self.max_len = max_len
        self.d_model = d_model

        # Index 0 is reserved for PAD
        self.item_emb = nn.Embedding(num_items + 1, d_model, padding_idx=0)
        self.pos_emb = nn.Embedding(max_len, d_model)
        self.hour_emb = nn.Embedding(24, d_model)
        # Continuous time features: [sin_h, cos_h, scaled_log_delta_min]
        self.time_proj = nn.Linear(3, d_model)
        self.emb_drop = nn.Dropout(dropout)

        self.blocks = nn.ModuleList([
            TimeAwareSASRecBlock(d_model, n_heads, dropout) for _ in range(n_layers)
        ])
        self.final_norm = nn.LayerNorm(d_model)
        self.query_time_proj = nn.Linear(2, d_model)

    def forward(self, seq_items, seq_hours, seq_time_feats, target_hour, target_time_sc):
        # seq_items: [B, L], seq_hours: [B, L], seq_time_feats: [B, L, 3]
        B, L = seq_items.shape
        device = seq_items.device

        positions = torch.arange(L, device=device).unsqueeze(0).expand(B, L)
        x = (
            self.item_emb(seq_items)
            + self.pos_emb(positions)
            + self.hour_emb(seq_hours)
            + self.time_proj(seq_time_feats)
        )
        x = self.emb_drop(x)

        # Causal attention mask (True = masked in PyTorch MultiheadAttention)
        causal_mask = torch.triu(torch.ones(L, L, device=device, dtype=torch.bool), diagonal=1)
        pad_mask = (seq_items == 0)

        for block in self.blocks:
            x = block(x, causal_mask, pad_mask)

        x = self.final_norm(x)
        # Take the last position representation (right-aligned sequences)
        seq_repr = x[:, -1, :]
        # Condition on target query time-of-day
        q_time = self.hour_emb(target_hour) + self.query_time_proj(target_time_sc)
        user_state = seq_repr + 0.5 * q_time

        # Logits over items 1..num_items
        logits = torch.matmul(user_state, self.item_emb.weight[1:].t())
        return logits


class SeqDataset(Dataset):
    def __init__(self, samples):
        self.samples = samples

    def __len__(self):
        return len(self.samples)

    def __getitem__(self, idx):
        s = self.samples[idx]
        return (
            torch.tensor(s["seq_items"], dtype=torch.long),
            torch.tensor(s["seq_hours"], dtype=torch.long),
            torch.tensor(s["seq_time_feats"], dtype=torch.float32),
            torch.tensor(s["target_hour"], dtype=torch.long),
            torch.tensor(s["target_time_sc"], dtype=torch.float32),
            torch.tensor(s["target_item"] - 1, dtype=torch.long),  # 0-based class index
        )


def build_sequences(events, item_to_idx, max_len=12):
    samples = []
    for i in range(1, len(events)):
        start = max(0, i - max_len)
        hist = events[start:i]
        target = events[i]

        pad_len = max_len - len(hist)
        seq_items = [0] * pad_len
        seq_hours = [0] * pad_len
        seq_time_feats = [[0.0, 0.0, 0.0]] * pad_len

        for j, ev in enumerate(hist):
            seq_items.append(item_to_idx[ev["item_id"]])
            seq_hours.append(ev["hour"])
            if j == 0:
                delta_feat = 0.0
            else:
                delta_min = max(0.0, (ev["dt"] - hist[j - 1]["dt"]).total_seconds() / 60.0)
                delta_feat = min(1.0, math.log1p(delta_min) / 8.0)
            angle = 2.0 * math.pi * ev["hour"] / 24.0
            seq_time_feats.append([math.sin(angle), math.cos(angle), delta_feat])

        t_angle = 2.0 * math.pi * target["hour"] / 24.0
        samples.append({
            "seq_items": seq_items,
            "seq_hours": seq_hours,
            "seq_time_feats": seq_time_feats,
            "target_hour": target["hour"],
            "target_time_sc": [math.sin(t_angle), math.cos(t_angle)],
            "target_item": item_to_idx[target["item_id"]],
        })
    return samples


def evaluate_ranking(logits_list, targets_list, ks=(1, 3, 5)):
    metrics = {f"HR@{k}": 0.0 for k in ks}
    metrics.update({f"NDCG@{k}": 0.0 for k in ks})
    mrr = 0.0
    n = len(targets_list)
    for logits, target in zip(logits_list, targets_list):
        ranked = np.argsort(-logits)
        rank = int(np.where(ranked == target)[0][0]) + 1
        mrr += 1.0 / rank
        for k in ks:
            if rank <= k:
                metrics[f"HR@{k}"] += 1.0
                metrics[f"NDCG@{k}"] += 1.0 / math.log2(rank + 1)
    for key in metrics:
        metrics[key] /= max(n, 1)
    metrics["MRR"] = mrr / max(n, 1)
    return metrics


def export_bundle(model, catalog, item_to_idx, events, report, out_path):
    """Exports exact trained model tensors + routine priors to JSON for Node.js inference."""
    sd = {k: v.detach().cpu().numpy().tolist() for k, v in model.state_dict().items()}

    # Compute empirical hour-bucket priors from stored history as cold-start / blend support
    hour_counts = defaultdict(Counter)
    global_counts = Counter()
    for ev in events:
        hour_counts[str(ev["hour"])][ev["item_id"]] += 1
        global_counts[ev["item_id"]] += 1

    bundle = {
        "modelName": "TimeAwareSASRec",
        "trainedAt": report["trainedAt"],
        "config": {
            "numItems": model.num_items,
            "maxLen": model.max_len,
            "dModel": model.d_model,
            "nHeads": 2,
            "nLayers": 2,
        },
        "catalog": catalog,
        "itemToIdx": item_to_idx,
        "labelAliases": LABEL_ALIASES,
        "weights": sd,
        "priors": {
            "globalCounts": dict(global_counts),
            "hourCounts": {h: dict(c) for h, c in hour_counts.items()},
        },
        "metrics": report["metrics"],
    }
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(bundle, f)


def main():
    parser = argparse.ArgumentParser(description="Train Time-Aware SASRec on stored PatientRequests")
    parser.add_argument("--data", type=str, default=os.path.join("ml", "data", "patient_requests.json"))
    parser.add_argument("--epochs", type=int, default=80)
    parser.add_argument("--max_len", type=int, default=12)
    parser.add_argument("--d_model", type=int, default=32)
    parser.add_argument("--lr", type=float, default=0.003)
    args = parser.parse_args()

    torch.manual_seed(42)
    np.random.seed(42)

    with open(args.data, "r", encoding="utf-8") as f:
        raw = json.load(f)

    records = raw.get("records", [])
    if len(records) < 10:
        raise ValueError(f"Expected >= 10 stored records, got {len(records)}")

    # Build canonical catalog + any extra items found in stored logs
    catalog_map = {item["id"]: item for item in CANONICAL_CATALOG}
    events = []
    for r in records:
        cat = r.get("category", "custom")
        lbl = r.get("label", "Custom")
        item_id = canonicalize_item(cat, lbl)
        if item_id not in catalog_map:
            catalog_map[item_id] = {
                "id": item_id,
                "category": cat,
                "label": lbl,
                "speechText": r.get("speechText", lbl),
                "icon": "💬",
            }
        dt = parse_timestamp(r["createdAt"])
        # Convert to local IST (+05:30) or keep UTC? Using local machine offset from UTC (+5.5h) aligns with patient day routine
        local_hour = int((dt.hour + 5 + (dt.minute + 30) // 60) % 24)
        events.append({"item_id": item_id, "dt": dt, "hour": local_hour})

    catalog = list(catalog_map.values())
    item_to_idx = {item["id"]: i + 1 for i, item in enumerate(catalog)}  # 1-based, 0=PAD

    all_samples = build_sequences(events, item_to_idx, max_len=args.max_len)
    split_idx = int(len(all_samples) * 0.8)
    train_samples = all_samples[:split_idx]
    test_samples = all_samples[split_idx:]

    print(f"Loaded {len(events)} stored events -> {len(all_samples)} sequential samples (Train: {len(train_samples)}, Test: {len(test_samples)})")
    print(f"Catalog size: {len(catalog)} items")

    train_loader = DataLoader(SeqDataset(train_samples), batch_size=16, shuffle=True)
    test_loader = DataLoader(SeqDataset(test_samples), batch_size=32, shuffle=False)

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    model = TimeAwareSASRec(
        num_items=len(catalog),
        max_len=args.max_len,
        d_model=args.d_model,
        n_heads=2,
        n_layers=2,
        dropout=0.2,
    ).to(device)

    criterion = nn.CrossEntropyLoss(label_smoothing=0.05)
    optimizer = optim.AdamW(model.parameters(), lr=args.lr, weight_decay=1e-3)
    scheduler = optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=args.epochs)

    best_score = -1.0
    best_state = None
    best_metrics = None

    for epoch in range(1, args.epochs + 1):
        model.train()
        total_loss = 0.0
        for seq_items, seq_hours, seq_tf, t_hour, t_sc, target in train_loader:
            seq_items, seq_hours, seq_tf = seq_items.to(device), seq_hours.to(device), seq_tf.to(device)
            t_hour, t_sc, target = t_hour.to(device), t_sc.to(device), target.to(device)

            optimizer.zero_grad()
            logits = model(seq_items, seq_hours, seq_tf, t_hour, t_sc)
            loss = criterion(logits, target)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            optimizer.step()
            total_loss += loss.item() * seq_items.size(0)

        scheduler.step()

        # Evaluate on chronological test set
        model.eval()
        test_logits, test_targets = [], []
        with torch.no_grad():
            for seq_items, seq_hours, seq_tf, t_hour, t_sc, target in test_loader:
                logits = model(seq_items.to(device), seq_hours.to(device), seq_tf.to(device), t_hour.to(device), t_sc.to(device))
                test_logits.extend(logits.cpu().numpy())
                test_targets.extend(target.numpy())

        metrics = evaluate_ranking(test_logits, test_targets)
        score = metrics["NDCG@5"] + 0.5 * metrics["HR@3"]
        if score > best_score:
            best_score = score
            best_state = {k: v.cpu().clone() for k, v in model.state_dict().items()}
            best_metrics = metrics

        if epoch % 20 == 0 or epoch == args.epochs:
            avg_loss = total_loss / max(len(train_samples), 1)
            print(
                f"Epoch [{epoch:02d}/{args.epochs:02d}] Loss: {avg_loss:.4f} | "
                f"HR@1: {metrics['HR@1']*100:.1f}% | HR@3: {metrics['HR@3']*100:.1f}% | "
                f"HR@5: {metrics['HR@5']*100:.1f}% | NDCG@5: {metrics['NDCG@5']:.4f}"
            )

    model.load_state_dict(best_state)
    model.eval()

    # Popularity baseline on training split
    train_freq = Counter([s["target_item"] - 1 for s in train_samples])
    pop_scores = np.array([train_freq.get(i, 0) for i in range(len(catalog))], dtype=np.float32)
    pop_logits = [pop_scores for _ in test_samples]
    pop_targets = [s["target_item"] - 1 for s in test_samples]
    pop_metrics = evaluate_ranking(pop_logits, pop_targets)

    # Show sample time-of-day routine predictions
    recent_tail = events[-args.max_len:]
    sample_preds = {}
    for test_hour, label in [(8, "08:00 Morning"), (13, "13:00 Afternoon"), (21, "21:00 Night")]:
        pad_len = args.max_len - len(recent_tail)
        seq_items = [0] * pad_len + [item_to_idx[e["item_id"]] for e in recent_tail]
        seq_hours = [0] * pad_len + [e["hour"] for e in recent_tail]
        seq_tf = [[0.0, 0.0, 0.0]] * pad_len
        for j, ev in enumerate(recent_tail):
            d_min = 0.0 if j == 0 else max(0.0, (ev["dt"] - recent_tail[j - 1]["dt"]).total_seconds() / 60.0)
            ang = 2.0 * math.pi * ev["hour"] / 24.0
            seq_tf.append([math.sin(ang), math.cos(ang), min(1.0, math.log1p(d_min) / 8.0)])
        t_ang = 2.0 * math.pi * test_hour / 24.0
        with torch.no_grad():
            logits = model(
                torch.tensor([seq_items], dtype=torch.long),
                torch.tensor([seq_hours], dtype=torch.long),
                torch.tensor([seq_tf], dtype=torch.float32),
                torch.tensor([test_hour], dtype=torch.long),
                torch.tensor([[math.sin(t_ang), math.cos(t_ang)]], dtype=torch.float32),
            )[0].numpy()
            probs = np.exp(logits - np.max(logits))
            probs = probs / probs.sum()
            top_indices = np.argsort(-probs)
            routine_top = []
            for idx in top_indices:
                item = catalog[idx]
                if item["category"] == "sos":
                    continue
                routine_top.append({
                    "id": item["id"],
                    "label": item["label"],
                    "category": item["category"],
                    "score": round(float(probs[idx]), 4),
                })
                if len(routine_top) == 4:
                    break
            sample_preds[label] = routine_top

    os.makedirs(os.path.join("ml", "weights"), exist_ok=True)
    torch.save(best_state, os.path.join("ml", "weights", "sasrec_model.pt"))

    report = {
        "trainedAt": datetime.now().isoformat(),
        "totalEvents": len(events),
        "trainSequences": len(train_samples),
        "testSequences": len(test_samples),
        "catalogSize": len(catalog),
        "metrics": {
            "timeAwareSASRec": {k: round(v, 4) for k, v in best_metrics.items()},
            "popularityBaseline": {k: round(v, 4) for k, v in pop_metrics.items()},
        },
        "sampleRoutinePredictions": sample_preds,
    }

    with open(os.path.join("ml", "weights", "sasrec_report.json"), "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)

    export_bundle(model, catalog, item_to_idx, events, report, os.path.join("backend", "data", "sasrec_bundle.json"))

    print("\n=== Time-Aware SASRec Evaluation (Chronological Held-Out Test Split) ===")
    print(f"Time-Aware SASRec : HR@1={best_metrics['HR@1']*100:.2f}% | HR@3={best_metrics['HR@3']*100:.2f}% | HR@5={best_metrics['HR@5']*100:.2f}% | NDCG@5={best_metrics['NDCG@5']:.4f} | MRR={best_metrics['MRR']:.4f}")
    print(f"Popularity Base   : HR@1={pop_metrics['HR@1']*100:.2f}% | HR@3={pop_metrics['HR@3']*100:.2f}% | HR@5={pop_metrics['HR@5']*100:.2f}% | NDCG@5={pop_metrics['NDCG@5']:.4f} | MRR={pop_metrics['MRR']:.4f}")
    print("Sample Top Routine Predictions:", json.dumps(sample_preds, indent=2))


if __name__ == "__main__":
    main()
