"""Compare CW-12 screenshots with Claude's artifact captures.

The mask file is emitted by tests/e2e/cw12.capture.mjs from live canvas and
clock rectangles. The demo band is excluded at capture time because it is a
required web-only control and is absent from the artifact reference.
"""

import json
from pathlib import Path

import numpy as np
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
MASKS = json.loads((ROOT / ".local/cw12_masks.json").read_text())
NAMES = ("Main_laptop_vi", "Main_laptop_en", "Phone_vi", "Phone_en")


def compare(name, actual_name=None):
    reference = np.asarray(Image.open(ROOT / "tests/ref" / f"{name}.png").convert("RGB"))
    actual_path = actual_name or ROOT / "handoff/shots" / f"20261203_CW-12_{name}.png"
    actual = np.asarray(Image.open(actual_path).convert("RGB"))
    height, width = reference.shape[:2]
    if actual.shape[1] != width:
        raise AssertionError(f"{name}: width {actual.shape[1]} != {width}")
    height_gap = abs(actual.shape[0] - height)
    if name.startswith("Main") and height_gap > 8:
        raise AssertionError(f"{name}: height gap {height_gap}px > 8px")
    height = min(height, actual.shape[0])
    reference = reference[:height]
    actual = actual[:height]
    mask = np.zeros((height, width), dtype=bool)
    for box in MASKS[name]:
        x0, y0 = max(0, int(box["x"])), max(0, int(box["y"]))
        x1, y1 = min(width, int(box["x"] + box["w"])), min(height, int(box["y"] + box["h"]))
        mask[y0:y1, x0:x1] = True
    delta = np.max(np.abs(reference.astype(np.int16) - actual.astype(np.int16)), axis=2)
    changed = (delta > 0) & ~mask
    eligible = (~mask).sum()
    percent = 100 * changed.sum() / eligible
    # Red marks every changed pixel. Gray is the unmasked reference; blue is masked.
    diff = np.repeat(np.mean(reference, axis=2, keepdims=True).astype(np.uint8), 3, axis=2)
    diff[changed] = (255, 0, 0)
    diff[mask] = (80, 130, 255)
    if actual_name is None:
        Image.fromarray(diff).save(ROOT / "handoff/shots" / f"20261203_CW-12_diff_{name}.png")
    print(f"{name}: {percent:.3f}% different, height gap {height_gap}px")
    return percent <= 1.5


def pair_percent(name, first, second, corrupt=False):
    left = np.asarray(Image.open(first).convert("RGB"))
    right = np.array(Image.open(second).convert("RGB"))
    if corrupt:
        right[100:220, 100:220] = (0, 0, 0)
    height = min(left.shape[0], right.shape[0])
    left, right = left[:height], right[:height]
    mask = np.zeros(left.shape[:2], dtype=bool)
    for box in MASKS[name]:
        x0, y0 = max(0, int(box["x"])), max(0, int(box["y"]))
        x1 = min(left.shape[1], int(box["x"] + box["w"]))
        y1 = min(height, int(box["y"] + box["h"]))
        mask[y0:y1, x0:x1] = True
    changed = np.any(left != right, axis=2) & ~mask
    return 100 * changed.sum() / (~mask).sum()


if __name__ == "__main__":
    results = [compare(name) for name in NAMES]
    print("Baseline control: replay of the reference DOM in the same Chrome")
    for name in NAMES:
        compare(name, ROOT / ".local" / f"cw12_replay_{name}.png")
    print("Runtime against replayed DOM, same Chrome")
    for name in NAMES:
        percent = pair_percent(name, ROOT / ".local" / f"cw12_replay_{name}.png", ROOT / "handoff/shots" / f"20261203_CW-12_{name}.png")
        print(f"{name}: {percent:.3f}% different")
        if percent > 1.5:
            raise AssertionError(f"Runtime differs from replayed DOM: {name}")
    control = pair_percent("Phone_vi", ROOT / ".local/cw12_replay_Phone_vi.png", ROOT / "handoff/shots/20261203_CW-12_Phone_vi.png", corrupt=True)
    print(f"Negative control (120×120 corruption): {control:.3f}% different")
    if control <= 1.5:
        raise AssertionError("Comparator did not detect an intentional visual defect")
    raise SystemExit(0 if all(results) else 1)
