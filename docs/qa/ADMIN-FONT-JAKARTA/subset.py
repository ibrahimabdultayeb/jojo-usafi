"""Regenerate the first-paint subset from the checked-in OFL font.
Run at repository root with fonttools 4.69.1 and brotli 1.2.0 or later.
"""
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
font.save(folder / "initial.woff2")
