#!/usr/bin/env python3
"""
Extract "Kitab Audio" (.xlsx) -> normalized catalogue.json

Reads values via openpyxl (cached computed values) and hyperlinks via raw
XML parsing (openpyxl does not expose the r:id external hyperlinks used here).

The xlsx is 22 product sheets + 1 README/glossary sheet, each with a
different schema. A per-sheet config drives the mapping below.
"""
import json
import re
import sys
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

import openpyxl

XLSX = sys.argv[1] if len(sys.argv) > 1 else "data/kitab-audio.xlsx"
OUT = sys.argv[2] if len(sys.argv) > 2 else "src/data/catalogue.json"

NS_R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
NS_MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"


# ----------------------------------------------------------------------------
# Hyperlink extraction (raw XML)
# ----------------------------------------------------------------------------
def sheet_files(zf):
    wb = zf.read("xl/workbook.xml").decode("utf-8")
    rels = zf.read("xl/_rels/workbook.xml.rels").decode("utf-8")
    rroot = ET.fromstring(rels)
    rid2target = {}
    for rel in rroot:
        rid = rel.get("Id")
        tgt = rel.get("Target")
        if tgt and not tgt.startswith("/"):
            tgt = "xl/" + tgt.lstrip("/")
        rid2target[rid] = tgt
    root = ET.fromstring(wb)
    return [(sh.get("name"), rid2target.get(sh.get(f"{{{NS_R}}}id")))
            for sh in root.iter(f"{{{NS_MAIN}}}sheet")]


def hyperlinks_for(zf, sheet_xml_path):
    if not sheet_xml_path:
        return {}
    xml = zf.read(sheet_xml_path).decode("utf-8")
    rels_path = sheet_xml_path.replace("worksheets/", "worksheets/_rels/") + ".rels"
    rid2url = {}
    if rels_path in zf.namelist():
        rroot = ET.fromstring(zf.read(rels_path).decode("utf-8"))
        for rel in rroot:
            if rel.get("Type", "").endswith("/hyperlink"):
                rid2url[rel.get("Id")] = rel.get("Target")
    root = ET.fromstring(xml)
    result = {}
    for hl in root.iter(f"{{{NS_MAIN}}}hyperlink"):
        ref = hl.get("ref")
        rid = hl.get(f"{{{NS_R}}}id")
        if ref and rid in rid2url:
            result[ref] = rid2url[rid]
    return result


# ----------------------------------------------------------------------------
# Schema config
# ----------------------------------------------------------------------------
# Per-sheet keys:
#   sheet, slug, header_row
#   name          -> col letter of product name
#   price         -> col letter of price (also carries the tokped link)
#   rank          -> {col: field}  (tier / value)
#   links         -> {col: slot}   pure link columns (shopee/tiktok/...)
#   review        -> col letter    text review (+ optional links.review)
#   mic           -> col letter    mic rank + optional links.mic
#   eq            -> col letter    eq text + optional links.eq
#   specs         -> {col: field}
#   scores        -> {col: field}
SHEETS = [
    {
        "sheet": "TWS", "slug": "tws", "header_row": 1,
        "name": "C", "price": "D",
        "rank": {"A": "tier", "B": "value"},
        "links": {"E": "shopee", "F": "tiktok"},
        "review": "H", "mic": "G", "eq": "M",
        "specs": {"I": "bluetooth_codec", "J": "battery", "K": "anc", "L": "transparency",
                  "Z": "gaming_mode", "AA": "sound_tuning", "AB": "ip_rating",
                  "AC": "multipoint", "AD": "eartips"},
        "scores": {"N": "overall", "O": "bass", "P": "lo_mid", "Q": "hi_mid", "R": "treble",
                   "S": "vocal", "T": "soundstage", "U": "separation", "V": "imaging",
                   "W": "timbre", "X": "punch", "Y": "clarity"},
    },
    {
        "sheet": "TWS NO KARET", "slug": "tws-no-karet", "header_row": 1,
        "name": "C", "price": "D",
        "rank": {"A": "value", "B": "tier"},
        "links": {"E": "shopee", "F": "tiktok"},
        "review": "G", "mic": "U",
        "specs": {"H": "bluetooth_codec", "I": "battery", "J": "anc", "K": "transparency",
                  "L": "equalizer", "R": "technicality", "S": "driver", "V": "gaming_mode",
                  "W": "ip_rating", "X": "multipoint"},
        "scores": {"M": "bass", "N": "lo_mid", "O": "hi_mid", "P": "treble", "Q": "vocal",
                   "T": "overall"},
    },
    {
        "sheet": "OWS", "slug": "ows", "header_row": 1,
        "name": "B", "price": "C",
        "rank": {"A": "value"},
        "links": {"D": "shopee", "E": "tiktok"},
        "review": "G",
        "specs": {"F": "bentuk", "P": "driver_quality", "Q": "fitting", "R": "battery",
                  "S": "ip_rating"},
        "scores": {"H": "overall", "I": "bass", "J": "lo_mid", "K": "hi_mid", "L": "treble",
                   "M": "vocal", "N": "soundstage", "O": "timbre"},
    },
    {
        "sheet": "IEM", "slug": "iem", "header_row": 3,
        "name": "C", "price": "D",
        "rank": {"A": "value", "B": "tier"},
        "links": {"E": "shopee", "F": "tiktok"},
        "review": "L", "eq": "Z",
        "specs": {"G": "kabel", "H": "monitor_fit", "I": "bias_percentage", "J": "bias_tonal",
                  "K": "driver", "AA": "koherensi", "AB": "volume_linearity",
                  "AC": "eartips", "AD": "kabel_recommend"},
        "scores": {"M": "overall", "N": "bass", "O": "lo_mid", "P": "hi_mid", "Q": "treble",
                   "R": "vocal", "T": "soundstage", "U": "imaging", "V": "separation",
                   "W": "timbre", "X": "punch", "Y": "detail"},
    },
    {
        "sheet": "Headset Normies", "slug": "headset-normies", "header_row": 1,
        "name": "C", "price": "D",
        "rank": {"A": "tier", "B": "value"},
        "links": {"E": "shopee", "F": "tiktok"},
        "review": "J",
        "specs": {"G": "fitting", "H": "ujung_cable", "I": "mic", "R": "equalizer"},
        "scores": {"K": "bass", "L": "lo_mid", "M": "hi_mid", "N": "treble", "O": "vocal",
                   "P": "technicality", "Q": "driver_quality"},
    },
    {
        "sheet": "W. Headphone", "slug": "w-headphone", "header_row": 1,
        "name": "C", "price": "D",
        "rank": {"A": "value", "B": "tier"},
        "links": {"E": "shopee", "F": "tiktok"},
        "review": "G", "mic": "P", "eq": "V",
        "specs": {"Q": "anc", "R": "transparency", "S": "tuning", "T": "codec", "U": "battery",
                  "W": "comfort", "X": "rasa_jepit", "Y": "rasa_nyaman", "Z": "ruang_pads",
                  "AA": "multipoint", "AB": "driver", "AC": "gaming_mode", "AD": "cable_mode"},
        "scores": {"H": "overall", "I": "bass", "J": "lo_mid", "K": "hi_mid", "L": "treble",
                   "M": "vocal", "N": "technicality", "O": "driver_quality"},
    },
    {
        "sheet": "Headphone", "slug": "headphone", "header_row": 2,
        "name": "B", "price": "C",
        "rank": {"A": "tier"},
        "links": {"D": "shopee", "E": "tiktok"},
        "review": "G",
        "specs": {"F": "needs", "H": "type", "P": "earpads", "Q": "fitting", "R": "tuning",
                  "S": "driver_type", "T": "impedance", "U": "equalizer"},
        "scores": {"I": "bass", "J": "lo_mid", "K": "hi_mid", "L": "treble", "M": "vocal",
                   "N": "technicality", "O": "driver_quality"},
    },
    {
        "sheet": "Dongle DAC", "slug": "dongle-dac", "header_row": 2,
        "name": "C", "price": "D",
        "rank": {"A": "tier", "B": "value"},
        "links": {"E": "shopee", "F": "tiktok"},
        "review": "V",
        "specs": {"G": "tipe_colokan", "H": "output", "I": "colok", "J": "dac_chip",
                  "K": "amp_chip", "L": "equalizer", "M": "sound_desc", "T": "analog_digital",
                  "U": "power", "W": "bluetooth", "X": "mic_input", "Y": "stack",
                  "Z": "tambahan_konektor"},
        "scores": {"N": "overall", "O": "dynamics", "P": "punch", "Q": "clarity",
                   "R": "soundstage", "S": "separation"},
    },
    {
        "sheet": "Blutut DAC", "slug": "blutut-dac", "header_row": 2,
        "name": "B", "price": "C",
        "rank": {"A": "value"},
        "links": {},
        "review": "Q",
        "specs": {"D": "tipe_colokan", "E": "output", "F": "colok", "G": "chip",
                  "H": "sound_desc", "O": "analog_digital", "P": "power", "R": "bluetooth",
                  "S": "mic_input", "T": "stack", "U": "tambahan_konektor"},
        "scores": {"I": "overall", "J": "dynamics", "K": "punch", "L": "clarity",
                   "M": "soundstage", "N": "separation"},
    },
    {
        "sheet": "Eartips", "slug": "eartips", "header_row": 2,
        "name": "B", "price": "C",
        "rank": {"A": "tier"},
        "links": {"D": "shopee", "G": "link"},
        "specs": {"E": "dipakai_di", "F": "karakter", "H": "pernah_dipakai"},
        "scores": {},
    },
    {
        "sheet": "Kabel", "slug": "kabel", "header_row": 1,
        "name": "B", "price": "C",
        "rank": {"A": "tier"},
        "links": {"D": "shopee", "E": "tiktok", "K": "link"},
        "specs": {"F": "mic", "G": "konektor_iem", "H": "konektor_device", "I": "bahan",
                  "J": "notes", "L": "jack_option"},
        "scores": {},
    },
    {
        "sheet": "Desktop DAC", "slug": "desktop-dac", "header_row": 1,
        "name": "B", "price": "C",
        "rank": {"A": "value"},
        "links": {"D": "shopee"},
        "review": "Q",
        "specs": {"E": "input_digital", "F": "output", "G": "type", "H": "chip",
                  "I": "sound_desc", "P": "analog_digital", "R": "bluetooth",
                  "S": "tambahan_konektor"},
        "scores": {"J": "overall", "K": "dynamics", "L": "punch", "M": "clarity",
                   "N": "soundstage", "O": "separation"},
    },
    {
        "sheet": "Gaming", "slug": "gaming", "header_row": 1,
        "name": "B", "price": "D",
        "rank": {"A": "tier"},
        "links": {"E": "shopee", "F": "tiktok"},
        "review": "G",
        "specs": {"C": "type", "O": "fitting", "P": "tuning", "Q": "microphone",
                  "R": "wireless", "S": "spatial", "T": "app", "U": "equalizer"},
        "scores": {"H": "bass", "I": "lo_mid", "J": "hi_mid", "K": "treble", "L": "vocal",
                   "M": "technicality", "N": "driver_quality"},
    },
    {
        "sheet": "Mic", "slug": "mic", "header_row": 1,
        "name": "B", "price": "C",
        "rank": {"A": "tier"},
        "links": {"D": "shopee_tiktok"},
        "review": "H",
        "specs": {"E": "type_capsule", "F": "connection", "G": "needs", "I": "polar_pattern",
                  "J": "dipakenya"},
        "scores": {},
    },
    {
        "sheet": "Headphone Amp", "slug": "headphone-amp", "header_row": 2,
        "name": "B", "price": "C",
        "rank": {"A": "tier"},
        "links": {"D": "shopee"},
        "review": "H",
        "specs": {"E": "input", "F": "output", "G": "feature"},
        "scores": {},
    },
    {
        "sheet": "Speaker 2 unit", "slug": "speaker", "header_row": 1,
        "name": "B", "price": "C",
        "rank": {"A": "value"},
        "links": {"D": "shopee", "N": "soundtest"},
        "review": "H",
        "specs": {"E": "needs", "F": "posisi", "G": "type", "I": "connection",
                  "J": "bluetooth", "K": "additional_feature", "L": "sub_out",
                  "M": "headphone_out", "O": "saran_subwoofer"},
        "scores": {},
    },
    {
        "sheet": "Blutut Speaker", "slug": "blutut-speaker", "header_row": 2,
        "name": "C", "price": "D",
        "rank": {"A": "value", "B": "tier"},
        "links": {"E": "shopee", "F": "tiktok", "O": "soundtest"},
        "review": "G",
        "specs": {"H": "size", "I": "mobile_friendly", "J": "connection", "K": "bluetooth",
                  "L": "stereo_mode", "M": "battery", "N": "ip_rating", "P": "additional"},
        "scores": {},
    },
    {
        "sheet": "Soundbar", "slug": "soundbar", "header_row": 2,
        "name": "B", "price": "C",
        "rank": {"A": "tier"},
        "links": {},
        "review": "E",
        "specs": {"D": "unit", "F": "immersive_audio", "G": "wired", "H": "wireless",
                  "I": "app", "J": "sub_connect"},
        "scores": {},
    },
    {
        "sheet": "DAP", "slug": "dap", "header_row": 1,
        "name": "A", "price": "B",
        "rank": {},
        "links": {},
        "specs": {"C": "android", "D": "output", "E": "dac_chip", "F": "battery",
                  "G": "bt_transmitter", "H": "bt_receiver", "I": "notes", "J": "notes2"},
        "scores": {},
    },
    {
        "sheet": "Soundcard", "slug": "soundcard", "header_row": 1,
        "name": "B", "price": "C",
        "rank": {"A": "tier"},
        "links": {},
        "review": "E",
        "specs": {"D": "input_output", "F": "varian"},
        "scores": {},
    },
    {
        "sheet": "Clip On Wireless", "slug": "clip-on-wireless", "header_row": 1,
        "name": "B", "price": "C",
        "rank": {"A": "tier"},
        "links": {"D": "shopee"},
        "review": "F",
        "specs": {"E": "connection", "G": "snr", "H": "spl", "I": "noise_cancel",
                  "J": "dipakenya"},
        "scores": {},
    },
    {
        "sheet": "ChargerPowerbank", "slug": "charger-powerbank", "header_row": 1,
        "name": "A", "price": "B",
        "rank": {},
        "links": {"B": "shopee", "C": "tiktok"},
        "specs": {},
        "scores": {},
    },
]

README_SHEET = "BACA INI DULU WOI"

CATEGORY_NAMES = {
    "tws": "TWS", "tws-no-karet": "TWS No Karet", "ows": "OWS", "iem": "IEM",
    "headset-normies": "Headset Normies", "w-headphone": "Wireless Headphone",
    "headphone": "Headphone", "dongle-dac": "Dongle DAC", "blutut-dac": "Bluetooth DAC",
    "eartips": "Eartips", "kabel": "Kabel", "desktop-dac": "Desktop DAC",
    "gaming": "Gaming", "mic": "Mic", "headphone-amp": "Headphone Amp",
    "speaker": "Speaker", "blutut-speaker": "Bluetooth Speaker", "soundbar": "Soundbar",
    "dap": "DAP", "soundcard": "Soundcard", "clip-on-wireless": "Clip On Wireless",
    "charger-powerbank": "Charger / Powerbank",
}

CATEGORY_GROUP = {
    "tws": "Earbuds", "tws-no-karet": "Earbuds", "ows": "Earbuds",
    "iem": "IEM", "eartips": "IEM", "kabel": "IEM",
    "headset-normies": "Headphones", "w-headphone": "Headphones",
    "headphone": "Headphones", "gaming": "Headphones",
    "dongle-dac": "DAC", "blutut-dac": "DAC", "desktop-dac": "DAC",
    "mic": "Microphones", "clip-on-wireless": "Microphones",
    "headphone-amp": "Amps & Speakers", "speaker": "Amps & Speakers",
    "blutut-speaker": "Amps & Speakers", "soundbar": "Amps & Speakers",
    "dap": "Players", "soundcard": "Other", "charger-powerbank": "Other",
}


def clean(v):
    if v is None:
        return ""
    if isinstance(v, float) and v.is_integer():
        v = int(v)
    return str(v).replace("\r", "").strip()


def split_lines(v):
    return [l.strip() for l in clean(v).split("\n") if l.strip()]


def to_num(v):
    if v is None:
        return None
    if isinstance(v, (int, float)):
        return round(float(v), 4)
    s = clean(v).replace(",", "").replace("Rp", "").replace(" ", "")
    m = re.search(r"-?\d+(?:\.\d+)?", s)
    if not m:
        return None
    try:
        return round(float(m.group()), 4)
    except ValueError:
        return None


def slugify(s):
    s = s.lower().strip()
    s = s.replace("+", "-plus")
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-")


def parse_price(v):
    raw = clean(v)
    return to_num(v), raw


def main():
    xlsx = Path(XLSX)
    if not xlsx.exists():
        print(f"ERROR: {xlsx} not found")
        sys.exit(1)

    wb = openpyxl.load_workbook(xlsx, data_only=True)
    zf = zipfile.ZipFile(xlsx)
    try:
        sheets_map = {name: path for name, path in sheet_files(zf)}
        hl_cache = {name: hyperlinks_for(zf, path) for name, path in sheets_map.items()}

        products = []
        seen_ids = {}
        for cfg in SHEETS:
            ws = wb[cfg["sheet"]]
            links = hl_cache.get(cfg["sheet"], {})
            header = cfg["header_row"]
            name_col = cfg["name"]
            cat = cfg["slug"]
            count = 0

            r = header + 1
            while r <= ws.max_row:
                name_raw = ws[f"{name_col}{r}"].value
                if name_raw is None or clean(name_raw) in ("", "-"):
                    r += 1
                    continue

                lines = split_lines(name_raw)
                name = lines[0] if lines else ""
                tagline = " · ".join(lines[1:]) if len(lines) > 1 else ""

                price_num, price_text = None, ""
                links_out = {}
                if cfg.get("price"):
                    pc = cfg["price"]
                    price_num, price_text = parse_price(ws[f"{pc}{r}"].value)
                    url = links.get(f"{pc}{r}")
                    if url:
                        links_out["tokped"] = url

                ranks = {}
                for col_letter, key in cfg.get("rank", {}).items():
                    val = clean(ws[f"{col_letter}{r}"].value)
                    if val and val not in ("-", ""):
                        ranks[key] = val

                for col_letter, slot in cfg.get("links", {}).items():
                    url = links.get(f"{col_letter}{r}")
                    if url:
                        links_out[slot] = url

                review_text = ""
                if cfg.get("review"):
                    rv = clean(ws[f"{cfg['review']}{r}"].value)
                    if rv and rv != "-":
                        review_text = rv
                    url = links.get(f"{cfg['review']}{r}")
                    if url:
                        links_out["review"] = url

                for key, col_letter in (("mic", cfg.get("mic")), ("eq", cfg.get("eq"))):
                    if not col_letter:
                        continue
                    url = links.get(f"{col_letter}{r}")
                    if url:
                        links_out[key] = url

                scores = {}
                for col_letter, key in cfg.get("scores", {}).items():
                    n = to_num(ws[f"{col_letter}{r}"].value)
                    if n is not None:
                        scores[key] = n

                specs = {}
                for col_letter, key in cfg.get("specs", {}).items():
                    val = clean(ws[f"{col_letter}{r}"].value)
                    if val and val not in ("-", ""):
                        specs[key] = val
                # mic / eq values into specs as well
                for key, col_letter in (("mic", cfg.get("mic")), ("eq", cfg.get("eq"))):
                    if col_letter:
                        val = clean(ws[f"{col_letter}{r}"].value)
                        if val and val not in ("-", ""):
                            specs["equalizer" if key == "eq" else "mic"] = val

                base_id = f"{cat}:{slugify(name)}"
                n = seen_ids.get(base_id, 0) + 1
                seen_ids[base_id] = n
                pid = base_id if n == 1 else f"{base_id}-{n}"

                product = {
                    "id": pid,
                    "category": cat,
                    "categoryName": CATEGORY_NAMES.get(cat, cfg["sheet"]),
                    "group": CATEGORY_GROUP.get(cat, "Other"),
                    "name": name,
                    "tagline": tagline,
                    "tier": ranks.get("tier"),
                    "value": ranks.get("value"),
                    "priceIdr": price_num,
                    "priceText": price_text,
                    "review": review_text,
                    "links": links_out,
                    "scores": scores,
                    "specs": specs,
                }
                products.append(product)
                count += 1
                r += 1

            print(f"{cfg['sheet']:20s} -> {count:4d} products")

        glossary = []
        if README_SHEET in wb.sheetnames:
            ws = wb[README_SHEET]
            for r in range(1, ws.max_row + 1):
                a = clean(ws[f"A{r}"].value)
                b = clean(ws[f"B{r}"].value)
                c = clean(ws[f"C{r}"].value)
                if a in ("Term", "READ ME FIRST", "") or not b:
                    continue
                if a.startswith("-") or len(a) > 60:
                    continue
                glossary.append({"term": a, "meaning": b, "example": c})

        result = {
            "source": {
                "author": "Fernanda Gunsan",
                "title": "Kitab Audio",
                "handle": "@fernandagunsan",
                "instagram": "https://www.instagram.com/fernandagunsan/",
                "tiktok": "https://www.tiktok.com/@fernandagunsan",
                "threads": "https://www.threads.net/@fernandagunsan",
                "youtube": "https://www.youtube.com/@fernandagunsanchannel",
                "updated": "19 November 2026",
                "disclaimer": (
                    "Review Sangat Subjektif. Semua produk sudah dites/coba dan penilaian "
                    "sesuai subjektivitas. Trust your ears."
                ),
            },
            "categories": [
                {"slug": c["slug"], "name": CATEGORY_NAMES.get(c["slug"], c["sheet"]),
                 "group": CATEGORY_GROUP.get(c["slug"], "Other"),
                 "count": sum(1 for p in products if p["category"] == c["slug"])}
                for c in SHEETS
            ],
            "glossary": glossary,
            "products": products,
        }

        Path(OUT).parent.mkdir(parents=True, exist_ok=True)
        Path(OUT).write_text(json.dumps(result, ensure_ascii=False, indent=1))
        n_links = sum(1 for p in products if p["links"])
        n_reviews = sum(1 for p in products if p.get("review"))
        print(f"\nTOTAL products: {len(products)}")
        print(f"Products with links: {n_links}")
        print(f"Products with review text: {n_reviews}")
        print(f"Glossary terms: {len(glossary)}")
        print(f"Wrote {OUT} ({Path(OUT).stat().st_size/1024:.0f} KB)")
    finally:
        zf.close()


if __name__ == "__main__":
    main()
