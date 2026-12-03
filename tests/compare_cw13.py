"""Compare all CW-13 pages with saved artifact DOM in the same Chrome."""

import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
MASKS = json.loads((ROOT / ".local/cw13_masks.json").read_text())


def compare(name):
    reference = np.asarray(Image.open(ROOT / ".local" / f"cw13_ref_{name}.png").convert("RGB"))
    actual = np.asarray(Image.open(ROOT / "handoff/shots" / f"20261203_CW-13_{name}.png").convert("RGB"))
    if actual.shape[1] != reference.shape[1]:
        raise AssertionError(f"{name}: widths {actual.shape[1]} vs {reference.shape[1]}")
    height_gap = abs(actual.shape[0] - reference.shape[0])
    height = min(actual.shape[0], reference.shape[0])
    actual, reference = actual[:height], reference[:height]
    mask = np.zeros(reference.shape[:2], dtype=bool)
    for box in MASKS[name]:
        x0, y0 = max(0, int(box["x"])), max(0, int(box["y"]))
        x1 = min(reference.shape[1], int(box["x"] + box["w"]))
        y1 = min(height, int(box["y"] + box["h"]))
        mask[y0:y1, x0:x1] = True
    changed = np.any(reference != actual, axis=2) & ~mask
    percent = 100 * changed.sum() / (~mask).sum()
    diff = np.repeat(np.mean(reference, axis=2, keepdims=True).astype(np.uint8), 3, axis=2)
    diff[changed] = (255, 0, 0)
    diff[mask] = (80, 130, 255)
    Image.fromarray(diff).save(ROOT / "handoff/shots" / f"20261203_CW-13_diff_{name}.png")
    passed = percent <= 1.5
    if "_laptop_" in name and height_gap > 8:
        passed = False
    print(f"{name}: {percent:.3f}% different, height gap {height_gap}px — {'PASS' if passed else 'FAIL'}")
    return passed


if __name__ == "__main__":
    results = [compare(name) for name in sorted(MASKS)]
    raise SystemExit(0 if all(results) else 1)
