#!/usr/bin/env python3
"""Optimize Tripo/Meshy GLB textures with Pillow so web 3D previews load fast."""

import argparse
import io
import json
import os
import struct
from pathlib import Path
from PIL import Image

GLB_MAGIC = b"glTF"
CHUNK_JSON = 0x4E4F534A
CHUNK_BIN = 0x004E4942


def pad4(data: bytes, fill: bytes) -> bytes:
    rem = len(data) % 4
    return data if rem == 0 else data + fill * (4 - rem)


def parse_glb(raw: bytes):
    magic, ver, length = struct.unpack_from("<4sII", raw, 0)
    if magic != GLB_MAGIC or ver != 2:
        raise ValueError("Not a valid glTF 2.0 binary (.glb)")
    pos = 12
    gltf_json, bin_chunk = None, b""
    while pos < len(raw):
        clen, ctype = struct.unpack_from("<II", raw, pos)
        cdata = raw[pos + 8 : pos + 8 + clen]
        pos += 8 + clen
        if ctype == CHUNK_JSON:
            gltf_json = json.loads(cdata.decode("utf-8").rstrip(" \x00"))
        elif ctype == CHUNK_BIN:
            bin_chunk = cdata
    if gltf_json is None:
        raise ValueError("Missing JSON chunk")
    return gltf_json, bin_chunk


def reencode_image(blob: bytes, mime: str, max_px: int, quality: int):
    img = Image.open(io.BytesIO(blob))
    if max(img.size) > max_px:
        img.thumbnail((max_px, max_px), Image.Resampling.LANCZOS)
    has_alpha = "A" in img.getbands() and img.getchannel("A").getextrema()[0] < 255
    out = io.BytesIO()
    if has_alpha:
        img.save(out, format="PNG", optimize=True)
        new_mime = "image/png"
    else:
        img.convert("RGB").save(out, format="JPEG", quality=quality, optimize=True)
        new_mime = "image/jpeg"
    data = out.getvalue()
    return (data, new_mime) if len(data) < len(blob) else (blob, mime)


def shrink_glb(src: Path, dst: Path, max_px: int = 1024, quality: int = 85):
    raw = src.read_bytes()
    gltf, bin_data = parse_glb(raw)
    bvs = gltf.get("bufferViews", [])
    imgs = gltf.get("images", [])
    if not imgs or not bin_data:
        dst.parent.mkdir(parents=True, exist_ok=True)
        dst.write_bytes(raw)
        return len(raw), len(raw), 0

    img_bv_idx = {im["bufferView"]: i for i, im in enumerate(imgs) if "bufferView" in im}
    new_bin = bytearray()
    shrunk = 0

    for idx, bv in enumerate(bvs):
        if bv.get("buffer", 0) != 0:
            continue
        off = bv.get("byteOffset", 0)
        ln = bv["byteLength"]
        seg = bin_data[off : off + ln]
        if idx in img_bv_idx:
            im = imgs[img_bv_idx[idx]]
            new_seg, new_mime = reencode_image(seg, im.get("mimeType", "image/png"), max_px, quality)
            if len(new_seg) < len(seg):
                shrunk += 1
                seg = new_seg
                im["mimeType"] = new_mime
        # Align each view to 4 bytes inside BIN
        while len(new_bin) % 4 != 0:
            new_bin.append(0)
        bv["byteOffset"] = len(new_bin)
        bv["byteLength"] = len(seg)
        new_bin.extend(seg)

    bin_padded = pad4(bytes(new_bin), b"\x00")
    if gltf.get("buffers"):
        gltf["buffers"][0]["byteLength"] = len(bin_padded)
    json_padded = pad4(json.dumps(gltf, separators=(",", ":"), ensure_ascii=False).encode("utf-8"), b" ")
    total_len = 12 + 8 + len(json_padded) + 8 + len(bin_padded)
    out = bytearray()
    out.extend(struct.pack("<4sII", GLB_MAGIC, 2, total_len))
    out.extend(struct.pack("<II", len(json_padded), CHUNK_JSON))
    out.extend(json_padded)
    out.extend(struct.pack("<II", len(bin_padded), CHUNK_BIN))
    out.extend(bin_padded)
    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_bytes(out)
    return len(raw), len(out), shrunk


def main():
    p = argparse.ArgumentParser(description="Shrink embedded GLB textures for CDN delivery")
    p.add_argument("inputs", nargs="+", help="Input .glb files or directory")
    p.add_argument("-o", "--out-dir", default="assets/models", help="Output directory")
    p.add_argument("--max-px", type=int, default=1024, help="Max texture dimension")
    p.add_argument("--quality", type=int, default=85, help="JPEG quality for opaque textures")
    args = p.parse_args()

    files = []
    for item in args.inputs:
        pt = Path(item)
        if pt.is_dir():
            files.extend(sorted(pt.glob("*.glb")))
        elif pt.is_file():
            files.append(pt)
    if not files:
        print("No .glb files found.")
        return
    out_dir = Path(args.out_dir)
    for src in files:
        dst = out_dir / src.name.lower()
        before, after, cnt = shrink_glb(src, dst, args.max_px, args.quality)
        print(f"{src.name} -> {dst} | {before/1024:.1f} KB -> {after/1024:.1f} KB (textures shrunk: {cnt})")


if __name__ == "__main__":
    main()
