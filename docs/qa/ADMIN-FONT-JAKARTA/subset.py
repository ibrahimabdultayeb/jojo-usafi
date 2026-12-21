"""Regenerate the first-paint subset from the checked-in OFL font.
Run at repository root with fonttools 4.69.1 and brotli 1.2.0 or later.
"""
import base64
import io
import json
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

folder = Path("src/app/(admin)/admin/fonts")
font = TTFont(folder / "plus-jakarta-sans-latin-wght-normal.woff2", recalcTimestamp=False)
options = subset.Options()
options.hinting = False
options.layout_features = ["kern", "tnum", "liga", "calt", "ccmp"]
subsetter = subset.Subsetter(options)
subsetter.populate(text="".join(chr(n) for n in range(32, 127)) + " ©·–—‘’“”•…−×÷")
subsetter.subset(font)
font.flavor = "woff2"
output = io.BytesIO()
font.save(output)
payload = {"woff2": base64.b64encode(output.getvalue()).decode("ascii")}
(folder / "initial.json").write_text(json.dumps(payload) + "\n", encoding="ascii")

