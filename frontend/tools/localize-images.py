#!/usr/bin/env python3
"""Ganti URL foto Stitch di index.html dengan file lokal.

Cara pakai:
  1. Unduh ketujuh foto ke assets/img/ dengan nama yang tertulis di atribut
     data-local pada tiap <img> (mis. assets/img/signature_siomay_plate.jpg).
  2. Jalankan:  python3 tools/localize-images.py
Hanya gambar yang file lokalnya sudah ada yang diganti; sisanya tetap memakai URL lama.
"""
import pathlib
import re

root = pathlib.Path(__file__).resolve().parent.parent
index = root / "index.html"
html = index.read_text(encoding="utf-8")

pattern = re.compile(r'(<img\b[^>]*?\bsrc=")([^"]+)("[^>]*?\bdata-local=")([^"]+)(")')


def swap(m):
    local = m.group(4)
    if (root / local).is_file():
        print("lokal :", local)
        return m.group(1) + local + m.group(3) + local + m.group(5)
    print("belum ada:", local)
    return m.group(0)


new = pattern.sub(swap, html)
index.write_text(new, encoding="utf-8")
