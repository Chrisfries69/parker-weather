#!/usr/bin/env python3
"""Build ski.json for the Parker weather app from official Colorado resort reports.

Standard library only. One failing source never aborts the run: the previous
good values for that resort are kept and marked stale, with their age.
Missing fields are null. A reported zero stays 0.
"""

from __future__ import annotations

import csv
import io
import json
import re
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from html import unescape
from pathlib import Path
from zoneinfo import ZoneInfo

MT = ZoneInfo("America/Denver")
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "ski.json"
UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
)
TIMEOUT = 30

NUM_FIELDS = (
    "snow_24h_in",
    "snow_48h_in",
    "snow_7d_in",
    "base_in",
    "lifts_open",
    "lifts_total",
)


def now_mt() -> datetime:
    return datetime.now(MT)


def iso(dt: datetime | None) -> str | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=MT)
    return dt.astimezone(MT).isoformat(timespec="seconds")


def parse_dt(value: str | None) -> datetime | None:
    if not value:
        return None
    s = value.strip()
    s = s.replace("Z", "+00:00")
    # 2026-12-03T16:49:29-0700
    m = re.match(r"^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})([+-]\d{2})(\d{2})$", s)
    if m:
        s = m.group(1) + m.group(2) + ":" + m.group(3)
    try:
        dt = datetime.fromisoformat(s)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=MT)
        return dt
    except ValueError:
        return None


def fetch(url: str, retries: int = 2) -> tuple[bytes | None, str | None, int | None]:
    last_err = None
    status = None
    for attempt in range(retries + 1):
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": UA,
                "Accept": "text/html,application/json,text/plain,*/*",
                "Accept-Language": "en-US,en;q=0.9",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
                status = resp.status
                data = resp.read()
                return data, None, status
        except urllib.error.HTTPError as e:
            status = e.code
            body = b""
            try:
                body = e.read()
            except Exception:
                pass
            last_err = f"HTTP {e.code}"
            # Retry flaky 500s (POWDR).
            if e.code >= 500 and attempt < retries:
                time.sleep(1.5 * (attempt + 1))
                continue
            return body or None, last_err, status
        except Exception as e:
            last_err = f"{type(e).__name__}: {e}"
            if attempt < retries:
                time.sleep(1.2 * (attempt + 1))
                continue
            return None, last_err, status
    return None, last_err, status


def decode(data: bytes | None) -> str:
    if not data:
        return ""
    for enc in ("utf-8", "latin-1"):
        try:
            return data.decode(enc)
        except UnicodeDecodeError:
            continue
    return data.decode("utf-8", "replace")


def strip_html(html: str) -> str:
    t = re.sub(r"<script[\s\S]*?</script>", " ", html, flags=re.I)
    t = re.sub(r"<style[\s\S]*?</style>", " ", t, flags=re.I)
    t = re.sub(r"<[^>]+>", " ", t)
    t = unescape(t)
    t = t.replace("\u201c", '"').replace("\u201d", '"').replace("\u2033", '"').replace("\u2019", "'")
    t = t.replace("\xa0", " ")
    return re.sub(r"\s+", " ", t)


def num(value) -> float | int | None:
    if value is None:
        return None
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return int(value) if float(value).is_integer() else float(value)
    s = unescape(str(value)).strip()
    s = s.replace("\u201c", '"').replace("\u201d", '"').replace("\u2033", '"')
    s = s.replace('"', "").replace("″", "").replace(",", "")
    s = s.strip()
    if s in ("", "-", "--", "—", "–", "n/a", "N/A", "null", "None"):
        return None
    m = re.search(r"-?\d+(?:\.\d+)?", s)
    if not m:
        return None
    n = float(m.group(0))
    return int(n) if n.is_integer() else n


def blank_resort(rid: str, name: str, source: str, source_url: str) -> dict:
    return {
        "id": rid,
        "name": name,
        "status": None,
        "snow_24h_in": None,
        "snow_48h_in": None,
        "snow_7d_in": None,
        "base_in": None,
        "base_label": None,
        "lifts_open": None,
        "lifts_total": None,
        "source": source,
        "source_url": source_url,
        "data_url": None,
        "fetched_at": None,
        "reported_at": None,
        "reported_at_text": None,
        "stale": False,
        "stale_age_hours": None,
        "live_refresh": None,
        "note": None,
        "station_snow": None,
    }


def status_from_lifts(open_n, total_n, explicit: str | None = None) -> str | None:
    if open_n is not None and open_n > 0:
        return "Open"
    if explicit:
        e = explicit.strip().lower()
        if e in ("open", "opened"):
            return "Open"
        if e in ("closed",):
            # If lifts are explicitly > 0 we already returned Open.
            if open_n == 0 or open_n is None:
                return "Closed"
    if open_n == 0 and total_n not in (None, 0):
        return "Closed"
    return None


# ---------------------------------------------------------------------------
# Parsers
# ---------------------------------------------------------------------------

def parse_mtnpowder_resort(obj: dict) -> dict:
    sr = obj.get("SnowReport") or {}

    def area_vals(area: dict | None) -> dict:
        area = area or {}
        return {
            "snow_24h_in": num(area.get("Last24HoursIn")),
            "snow_48h_in": num(area.get("Last48HoursIn")),
            "snow_7d_in": num(area.get("Last7DaysIn")),
            "base_in": num(area.get("BaseIn")),
        }

    base = area_vals(sr.get("BaseArea"))
    mid = area_vals(sr.get("MidMountainArea"))
    chosen = base
    base_label = None
    # A-Basin publishes dashes in BaseArea and numbers at mid-mountain.
    if all(base[k] is None for k in ("snow_24h_in", "snow_48h_in", "snow_7d_in", "base_in")):
        if any(mid[k] is not None for k in ("snow_24h_in", "snow_48h_in", "snow_7d_in", "base_in")):
            chosen = mid
            base_label = "mid-mountain"
    lifts_open = num(sr.get("TotalOpenLifts"))
    lifts_total = num(sr.get("TotalLifts"))
    explicit = obj.get("OperatingStatus")
    return {
        "status": status_from_lifts(lifts_open, lifts_total, explicit if isinstance(explicit, str) else None),
        "snow_24h_in": chosen["snow_24h_in"],
        "snow_48h_in": chosen["snow_48h_in"],
        "snow_7d_in": chosen["snow_7d_in"],
        "base_in": chosen["base_in"],
        "base_label": base_label,
        "lifts_open": lifts_open,
        "lifts_total": lifts_total,
        "reported_at": iso(parse_dt(sr.get("LastUpdate"))),
        "reported_at_text": sr.get("LastUpdate"),
        "operating_status_raw": explicit,
    }


def fetch_mtnpowder_id(resort_id: int) -> tuple[dict | None, str | None]:
    url = f"https://mtnpowder.com/feed?resortId={resort_id}"
    data, err, status = fetch(url)
    if err or not data:
        return None, err or f"HTTP {status}"
    try:
        obj = json.loads(decode(data))
    except json.JSONDecodeError as e:
        return None, f"invalid JSON: {e}"
    if not isinstance(obj, dict) or "SnowReport" not in obj:
        return None, "unexpected MtnPowder payload"
    parsed = parse_mtnpowder_resort(obj)
    parsed["data_url"] = url
    return parsed, None


def fetch_mtnpowder_named(name: str) -> tuple[dict | None, str | None]:
    url = "https://mtnpowder.com/feed?resortPath=arapahoe-basin"
    data, err, status = fetch(url, retries=1)
    if err or not data:
        return None, err or f"HTTP {status}"
    try:
        obj = json.loads(decode(data))
    except json.JSONDecodeError as e:
        return None, f"invalid JSON: {e}"
    resorts = obj.get("Resorts") if isinstance(obj, dict) else None
    if not isinstance(resorts, list):
        return None, "MtnPowder all-resorts feed missing Resorts"
    for r in resorts:
        if r.get("Name") == name:
            parsed = parse_mtnpowder_resort(r)
            parsed["data_url"] = url
            return parsed, None
    return None, f"{name} not in MtnPowder all-resorts feed"


def fetch_aspen() -> tuple[dict[str, dict], list[dict]]:
    weather_url = "https://www.aspensnowmass.com/AspenSnowmass/WeatherDashboard/Feed"
    results: dict[str, dict] = {}
    statuses = []
    data, err, status = fetch(weather_url)
    mountains = {}
    if err or not data:
        statuses.append(src("aspen-weather", weather_url, False, err or f"HTTP {status}"))
    else:
        try:
            obj = json.loads(decode(data))
            for m in obj.get("mountains") or []:
                mountains[m.get("name")] = m
            statuses.append(src("aspen-weather", weather_url, True, None))
        except json.JSONDecodeError as e:
            statuses.append(src("aspen-weather", weather_url, False, f"invalid JSON: {e}"))

    lift_names = {
        "Aspen Mountain": "AspenMountain",
        "Snowmass": "Snowmass",
        "Aspen Highlands": "AspenHighlands",
        "Buttermilk": "Buttermilk",
    }
    for display, param in lift_names.items():
        lift_url = f"https://www.aspensnowmass.com/aspensnowmass/liftstatus/feed?mountain={param}"
        ldata, lerr, lstatus = fetch(lift_url)
        lifts_open = lifts_total = None
        lift_ok = False
        if lerr or not ldata:
            statuses.append(src(f"aspen-lifts-{param}", lift_url, False, lerr or f"HTTP {lstatus}"))
        else:
            try:
                lobj = json.loads(decode(ldata))
                lifts = lobj.get("liftStatuses") or []
                if isinstance(lifts, list) and lifts:
                    lifts_total = len(lifts)
                    lifts_open = sum(1 for x in lifts if str(x.get("status", "")).lower() == "open")
                    lift_ok = True
                    statuses.append(src(f"aspen-lifts-{param}", lift_url, True, None))
                else:
                    statuses.append(src(f"aspen-lifts-{param}", lift_url, False, "no liftStatuses"))
            except json.JSONDecodeError as e:
                statuses.append(src(f"aspen-lifts-{param}", lift_url, False, f"invalid JSON: {e}"))

        m = mountains.get(display)
        weather_ok = m is not None
        if not weather_ok and not lift_ok:
            results[display] = {"ok": False, "error": "Aspen weather and lift feeds failed"}
            continue
        snow = ((m or {}).get("weather") or {}).get("snow") or {}

        def imp(key):
            node = snow.get(key)
            if isinstance(node, dict):
                return num(node.get("imperial"))
            return num(node)

        results[display] = {
            "ok": True,
            "status": status_from_lifts(lifts_open, lifts_total),
            "snow_24h_in": imp("_24_hour") if weather_ok else None,
            "snow_48h_in": imp("_48_hour") if weather_ok else None,
            "snow_7d_in": imp("_7_day") if weather_ok else None,
            "base_in": None,
            "base_label": None,
            "lifts_open": lifts_open,
            "lifts_total": lifts_total,
            "reported_at": None,
            "reported_at_text": None,
            "data_url": weather_url,
            "partial": (not weather_ok) or (not lift_ok),
        }
    return results, statuses


def parse_powdr(text: str) -> dict:
    def grab(label: str):
        m = re.search(rf"{re.escape(label)}\s*:\s*([0-9]+(?:\.[0-9]+)?)", text, re.I)
        return num(m.group(1)) if m else None

    reported = re.search(r"Published Date:\s*([0-9:\- ]+)", text)
    reported_text = reported.group(1).strip() if reported else None
    reported_iso = None
    if reported_text:
        try:
            dt = datetime.strptime(reported_text, "%Y-%m-%d %H:%M:%S").replace(tzinfo=MT)
            reported_iso = iso(dt)
        except ValueError:
            reported_iso = None
    return {
        "snow_24h_in": grab("24 Hour Total"),
        "snow_48h_in": grab("48 Hour Total"),
        "snow_7d_in": grab("7 Day Total"),
        "base_in": grab("Base Depth"),
        "base_label": None,
        "reported_at": reported_iso,
        "reported_at_text": reported_text,
    }


def fetch_powdr(url: str) -> tuple[dict | None, str | None]:
    data, err, status = fetch(url, retries=3)
    text = decode(data)
    if err or not data:
        return None, err or f"HTTP {status}"
    if "24 Hour Total" not in text and "Base Depth" not in text:
        return None, "POWDR text did not contain snow totals"
    return parse_powdr(text), None


def wolf_pairs(html: str) -> dict[str, str]:
    pairs = re.findall(
        r"snow-report-left-text[^>]*>([\s\S]*?)</div>\s*<div[^>]*snow-report-right-text[^>]*>([\s\S]*?)</div>",
        html,
    )
    out = {}
    for a, b in pairs:
        a = unescape(re.sub(r"<[^>]+>", " ", a))
        b = unescape(re.sub(r"<[^>]+>", " ", b))
        a = re.sub(r"\s+", " ", a).strip()
        b = re.sub(r"\s+", " ", b).strip()
        out[a] = b
    return out


def parse_wolf(html: str) -> dict | None:
    pairs = wolf_pairs(html)
    if not pairs:
        return None

    def find_suffix(suffix: str):
        for k, v in pairs.items():
            if k.lower().endswith(suffix.lower()) or k.lower() == suffix.lower():
                return num(v)
        return None

    text = strip_html(html)
    lifts_open = None
    m = re.search(r"(\d+)\s+lifts open", text, re.I)
    if m:
        lifts_open = num(m.group(1))
    reported_text = None
    m = re.search(r"Snow Conditions Updated:\s*([^<]{0,40})", html, re.I)
    if not m:
        m = re.search(r"Snow Conditions Updated:\s*(.{0,40})", text, re.I)
    if m:
        reported_text = re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", " ", m.group(1)))).strip()
        reported_text = reported_text.split("Ski Patroller")[0].strip(" -")
    base = find_suffix("Midway Snow Depth")
    return {
        "snow_24h_in": find_suffix("24 hours"),
        "snow_48h_in": find_suffix("48 hours"),
        "snow_7d_in": find_suffix("7 days"),
        "base_in": base,
        "base_label": "midway" if base is not None else None,
        "lifts_open": lifts_open,
        "lifts_total": None,
        "status": "Open" if lifts_open and lifts_open > 0 else None,
        "reported_at": None,
        "reported_at_text": reported_text,
    }


def parse_monarch(html: str) -> dict | None:
    m = re.search(
        r'<table class="accumulation__table">([\s\S]*?)</table>',
        html,
        re.I,
    )
    if not m:
        return None
    table = m.group(1)
    heads = re.findall(r"<th[^>]*>([\s\S]*?)</th>", table, re.I)
    labels = re.findall(r"<td[^>]*>([\s\S]*?)</td>", table, re.I)
    heads = [re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", " ", h))).strip() for h in heads]
    labels = [re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", " ", h))).strip() for h in labels]
    if len(heads) != len(labels) or not heads:
        return None
    mapped = {labels[i].lower(): num(heads[i]) for i in range(len(heads))}
    text = strip_html(html)
    lo = lt = None
    lm = re.search(r"Lifts Open:\s*(\d+)\s*of\s*(\d+)", text, re.I)
    if lm:
        lo, lt = num(lm.group(1)), num(lm.group(2))
    reported_text = None
    rm = re.search(r"Last Updated:\s*([A-Za-z]+ \d{1,2}, \d{4}\s*-\s*\d{1,2}:\d{2}\s*[AP]M)", text, re.I)
    if rm:
        reported_text = rm.group(1).strip()
    return {
        "snow_24h_in": mapped.get("24 hours"),
        "snow_48h_in": mapped.get("48 hours"),
        "snow_7d_in": mapped.get("7 days"),
        "base_in": mapped.get("base"),
        "base_label": None,
        "lifts_open": lo,
        "lifts_total": lt,
        "status": status_from_lifts(lo, lt),
        "reported_at": None,
        "reported_at_text": reported_text,
    }


def parse_loveland(html: str) -> dict | None:
    if "report-8am" not in html and "24 HOUR" not in html:
        return None
    # Pairs of <h1>value</h1> then <h5>label</h5>
    pairs = re.findall(r"<h1[^>]*>([\s\S]*?)</h1>\s*<h5[^>]*>([\s\S]*?)</h5>", html, re.I)
    mapped = {}
    for val, lab in pairs:
        val = re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", " ", val))).strip()
        lab = re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", " ", lab))).strip().lower()
        # The first h1 can include the report heading ("6:00 AM REPORT ... 3\"").
        # Use the last number in the cell so the clock time is not read as snow.
        nums = re.findall(r"-?\d+(?:\.\d+)?", val.replace(",", ""))
        mapped[lab] = nums[-1] if nums else val
    if "24 hour" not in mapped:
        return None
    lifts_open = lifts_total = None
    # "4 " in h1 and "of 10 LIFTS" in h5
    for lab, val in mapped.items():
        lm = re.search(r"of\s+(\d+)\s+lifts", lab)
        if lm:
            lifts_open = num(val)
            lifts_total = num(lm.group(1))
    base = num(mapped.get("mid-mtn"))
    text = strip_html(html)
    reported_text = None
    rm = re.search(r"(\d{1,2}:\d{2}\s*[AP]M REPORT)\s*[–-]\s*([A-Za-z]+ \d{1,2}, \d{4})", text, re.I)
    if rm:
        reported_text = f"{rm.group(1)} {rm.group(2)}"
    return {
        "snow_24h_in": num(mapped.get("24 hour")),
        "snow_48h_in": num(mapped.get("48 hour")),
        "snow_7d_in": None,  # page reports 72 hour, not 7 day
        "base_in": base,
        "base_label": "mid-mountain" if base is not None else None,
        "lifts_open": lifts_open,
        "lifts_total": lifts_total,
        "status": status_from_lifts(lifts_open, lifts_total),
        "reported_at": None,
        "reported_at_text": reported_text,
        "note": 'The "TOTAL" cell on the Loveland report is not labeled base or season, so it is not used.',
    }


def parse_granby(html: str) -> dict | None:
    labels = re.findall(r'gbr-snow-report__label">([\s\S]*?)</', html)
    nums = re.findall(r'gbr-snow-report__number">([\s\S]*?)</', html)
    labels = [re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", " ", x))).strip().lower() for x in labels]
    nums = [re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", " ", x))).strip() for x in nums]
    if not labels or len(labels) != len(nums):
        return None
    mapped = {labels[i]: num(nums[i]) for i in range(len(labels))}
    if "24 hour" not in mapped and "base" not in mapped:
        return None
    lo = lt = None
    lm = re.search(r'gbr-trail-dashboard__label">\s*(\d+)\s*/\s*(\d+)\s*LIFTS OPEN', html, re.I)
    if lm:
        lo, lt = num(lm.group(1)), num(lm.group(2))
    reported_text = None
    um = re.search(r'gbr-snow-report__updated">([\s\S]*?)</', html)
    if um:
        reported_text = re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", " ", um.group(1)))).strip()
    return {
        "snow_24h_in": mapped.get("24 hour"),
        "snow_48h_in": mapped.get("48 hour"),
        "snow_7d_in": None,
        "base_in": mapped.get("base"),
        "base_label": None,
        "lifts_open": lo,
        "lifts_total": lt,
        "status": status_from_lifts(lo, lt),
        "reported_at": None,
        "reported_at_text": reported_text,
    }


def parse_purgatory(html: str) -> dict | None:
    cells = re.findall(r'<td class="m-js-header-snow-cell">([\s\S]*?)</td>', html)
    texts = []
    for c in cells:
        s = unescape(re.sub(r"<[^>]+>", " ", c))
        s = s.replace("\u201c", '"').replace("\u201d", '"').replace("\u2033", '"')
        texts.append(re.sub(r"\s+", " ", s).strip())
    mapped = {}
    for s in texts:
        low = s.lower()
        if "24 hr" in low:
            mapped["24"] = num(s)
        elif "48 hr" in low:
            mapped["48"] = num(s)
        elif "7 day" in low:
            mapped["7"] = num(s)
        elif "base depth" in low:
            mapped["base"] = num(s)
    if not mapped:
        return None
    # Donut numbers: trails "of 115", lifts "of 12". The number precedes the "of N" tspan.
    lifts_open = lifts_total = None
    donuts = re.findall(r"<text[\s\S]*?</text>", html)
    parsed_donuts = []
    for d in donuts:
        s = unescape(re.sub(r"<[^>]+>", " ", d))
        s = re.sub(r"\s+", " ", s).strip()
        parsed_donuts.append(s)
    # Expect sequences like "37" then "of 115", "3" then "of 12"
    for i, s in enumerate(parsed_donuts):
        m = re.match(r"of\s+(\d+)$", s, re.I)
        if m and i > 0:
            prev = num(parsed_donuts[i - 1])
            total = num(m.group(1))
            # The lift donut total is 12; trail donut is larger. Identify by nearby label.
            window = html[html.find(d) : html.find(d) + 800] if d in html else ""
            if "Lifts Open" in window or (total is not None and total <= 20 and "lift" in window.lower()):
                lifts_open, lifts_total = prev, total
    if lifts_open is None:
        # Count lift status list items as fallback.
        opens = len(re.findall(r'class="[^"]*m-lift-status-open', html))
        closed = len(re.findall(r'class="[^"]*m-lift-status-closed', html))
        if opens + closed > 0:
            lifts_open = opens
            lifts_total = opens + closed
    return {
        "snow_24h_in": mapped.get("24"),
        "snow_48h_in": mapped.get("48"),
        "snow_7d_in": mapped.get("7"),
        "base_in": mapped.get("base"),
        "base_label": None,
        "lifts_open": lifts_open,
        "lifts_total": lifts_total,
        "status": status_from_lifts(lifts_open, lifts_total),
        "reported_at": None,
        "reported_at_text": None,
    }


def parse_telluride(html: str) -> dict | None:
    block = re.search(r'tsr-report-app-snow-totals-total">([\s\S]*?)</div>', html)
    if not block:
        return None
    pairs = re.findall(r"<span>([\s\S]*?)</span>\s*<span><strong>([\s\S]*?)</strong></span>", block.group(1))
    mapped = {}
    for lab, val in pairs:
        lab = re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", " ", lab))).strip().lower()
        mapped[lab] = num(val)
    if "last 24 hours" not in mapped:
        return None
    depth = None
    dm = re.search(
        r"<span>\s*Snow depth\s*</span>\s*<span><strong>([\s\S]*?)</strong></span>",
        html,
        re.I,
    )
    if dm:
        depth = num(unescape(re.sub(r"<[^>]+>", " ", dm.group(1))))
    lo = lt = None
    lm = re.search(r"(\d+)\s*/\s*(\d+)\s*lifts open", strip_html(html), re.I)
    if lm:
        lo, lt = num(lm.group(1)), num(lm.group(2))
    text = strip_html(html)
    reported_text = None
    rm = re.search(r"Last Updated:\s*([A-Za-z]+ \d{1,2}, \d{4} at \d{1,2}:\d{2}\s*[ap]m)", text, re.I)
    if rm:
        reported_text = rm.group(1).strip()
    return {
        "snow_24h_in": mapped.get("last 24 hours"),
        "snow_48h_in": mapped.get("last 48 hours"),
        "snow_7d_in": mapped.get("last 7 days"),
        "base_in": depth,
        "base_label": "snow depth" if depth is not None else None,
        "lifts_open": lo,
        "lifts_total": lt,
        "status": status_from_lifts(lo, lt),
        "reported_at": None,
        "reported_at_text": reported_text,
        "note": "Overnight snowfall is a separate label from last 24 hours and is not used as the 24h value.",
    }


def parse_sunlight(html: str) -> dict | None:
    pairs = re.findall(
        r'elementor-icon-box-title">([\s\S]*?)</span>\s*</span><p class="elementor-icon-box-description">\s*([\s\S]*?)</p>',
        html,
    )
    mapped = {}
    for a, b in pairs:
        a = re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", " ", a))).strip().lower()
        b = re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", " ", b))).strip()
        mapped[a] = b
    if "last 24 hours" not in mapped and "24 hrs" not in mapped:
        return None
    lo = lt = None
    lifts = mapped.get("open lifts")
    if lifts:
        lm = re.search(r"(\d+)\s*/\s*(\d+)", lifts)
        if lm:
            lo, lt = num(lm.group(1)), num(lm.group(2))
    return {
        "snow_24h_in": num(mapped.get("last 24 hours", mapped.get("24 hrs"))),
        "snow_48h_in": num(mapped.get("last 48 hours", mapped.get("48 hrs"))),
        "snow_7d_in": None,
        "base_in": num(mapped.get("base depth")),
        "base_label": None,
        "lifts_open": lo,
        "lifts_total": lt,
        "status": status_from_lifts(lo, lt),
        "reported_at": None,
        "reported_at_text": None,
    }


def parse_silverton(html: str) -> dict | None:
    pairs = re.findall(
        r'<div class="number">\s*([\s\S]*?)</div>\s*<div class="description">\s*([\s\S]*?)</div>',
        html,
    )
    mapped = {}
    for val, lab in pairs:
        val = re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", " ", val))).strip()
        lab = re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", " ", lab))).strip().lower()
        mapped[lab] = num(val)
    if "24 hours" not in mapped:
        return None
    return {
        "snow_24h_in": mapped.get("24 hours"),
        "snow_48h_in": mapped.get("48 hours"),
        "snow_7d_in": None,
        "base_in": None,
        "base_label": None,
        "lifts_open": None,
        "lifts_total": None,
        "status": None,
        "reported_at": None,
        "reported_at_text": None,
    }


def parse_powderhorn(html: str) -> dict | None:
    text = strip_html(html)
    if "Fresh & base" not in text and "Base Depth" not in text:
        return None
    # Snowfall stats are em dashes when not reported. Only accept a number
    # immediately before the label.
    def before(label: str):
        m = re.search(rf"([0-9]+(?:\.[0-9]+)?)\s*\"?\s*{re.escape(label)}", text, re.I)
        if m:
            return num(m.group(1))
        # dash form
        if re.search(rf"[—–-]\s*{re.escape(label)}", text):
            return None
        return None

    i = html.find("pgri-clist--lifts")
    lifts_open = lifts_total = None
    if i >= 0:
        chunk = html[i : i + 12000]
        end = chunk.find("Runs")
        if end > 0:
            chunk = chunk[:end]
        pills = re.findall(r"pgri-clist__pill[^>]*>([\s\S]*?)</span>", chunk)
        pills = [re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", " ", p))).strip().lower() for p in pills]
        if pills:
            lifts_total = len(pills)
            lifts_open = sum(1 for p in pills if p == "open")
    snow24 = before("24 Hours")
    snow48 = before("48 Hours")
    snow7 = before("7 Days")
    base = before("Base Depth")
    return {
        "snow_24h_in": snow24,
        "snow_48h_in": snow48,
        "snow_7d_in": snow7,
        "base_in": base,
        "base_label": None,
        "lifts_open": lifts_open,
        "lifts_total": lifts_total,
        "status": status_from_lifts(lifts_open, lifts_total),
        "reported_at": None,
        "reported_at_text": None,
        "note": None if any(v is not None for v in (snow24, snow48, snow7, base)) else "Official snowfall block is dashes (not reported).",
    }


def parse_abasin_page(html: str) -> dict | None:
    chips = re.findall(r'class="hdr8-chip"[^>]*>([\s\S]*?)</a>', html)
    snow24 = None
    lo = lt = None
    found = False
    for c in chips:
        s = unescape(re.sub(r"<[^>]+>", " ", c))
        s = s.replace("\u201c", '"').replace("\u201d", '"')
        s = re.sub(r"\s+", " ", s).strip()
        if "24h snow" in s.lower():
            snow24 = num(s)
            found = True
        if "lifts open" in s.lower():
            lm = re.search(r"(\d+)\s*/\s*(\d+)", s)
            if lm:
                lo, lt = num(lm.group(1)), num(lm.group(2))
                found = True
    if not found:
        return None
    return {
        "snow_24h_in": snow24,
        "lifts_open": lo,
        "lifts_total": lt,
        "status": status_from_lifts(lo, lt),
    }


def parse_cooper_page(html: str) -> dict | None:
    imgs = re.findall(
        r"https://www\.skicooper\.com/wp-content/uploads/\d{4}/\d{2}/SNOW_CONDITIONS[^\"'\s]+",
        html,
    )
    if not imgs and "Snow Report" not in html:
        return None
    image = imgs[0] if imgs else None
    return {
        "snow_24h_in": None,
        "snow_48h_in": None,
        "snow_7d_in": None,
        "base_in": None,
        "lifts_open": None,
        "lifts_total": None,
        "status": None,
        "note": "Official snow report is a daily image, not machine-readable text. Numbers are left blank.",
        "image_url": image,
    }


VAIL_URLS = {
    "vail": [
        "https://www.vail.com/the-mountain/mountain-conditions/snow-and-weather-report.aspx",
        "https://www.vail.com/the-mountain/mountain-conditions/terrain-and-lift-status.aspx",
    ],
    "breckenridge": [
        "https://www.breckenridge.com/the-mountain/mountain-conditions/snow-and-weather-report.aspx",
    ],
    "keystone": [
        "https://www.keystoneresort.com/the-mountain/mountain-conditions/snow-and-weather-report.aspx",
    ],
    "beaver-creek": [
        "https://www.beavercreek.com/the-mountain/mountain-conditions/snow-and-weather-report.aspx",
    ],
    "crested-butte": [
        "https://www.skicb.com/the-mountain/mountain-conditions/snow-and-weather-report.aspx",
    ],
}


def extract_embedded_json(html: str, marker: str):
    i = html.find(marker)
    if i < 0:
        return None
    # Find the next { or [ after the marker.
    brace = html.find("{", i)
    bracket = html.find("[", i)
    starts = [p for p in (brace, bracket) if p >= 0]
    if not starts:
        return None
    start = min(starts)
    opener = html[start]
    closer = "}" if opener == "{" else "]"
    depth = 0
    in_str = False
    esc = False
    for j in range(start, min(len(html), start + 2_000_000)):
        ch = html[j]
        if in_str:
            if esc:
                esc = False
            elif ch == "\\":
                esc = True
            elif ch == '"':
                in_str = False
            continue
        if ch == '"':
            in_str = True
        elif ch == opener:
            depth += 1
        elif ch == closer:
            depth -= 1
            if depth == 0:
                blob = html[start : j + 1]
                try:
                    return json.loads(blob)
                except json.JSONDecodeError:
                    return None
    return None


def parse_vail_html(html: str) -> dict | None:
    low = html.lower()
    if "access denied" in low or "cannot process your request" in low:
        return None
    obj = None
    for marker in ("TerrainStatusFeed", "snowReportData"):
        obj = extract_embedded_json(html, marker)
        if obj is not None:
            break
    if obj is None:
        return None
    # We do not guess field names into numbers unless they are obvious.
    found = {"snow_24h_in": None, "snow_48h_in": None, "snow_7d_in": None, "base_in": None, "lifts_open": None, "lifts_total": None}

    def walk(node):
        if isinstance(node, dict):
            for k, v in node.items():
                kl = str(k).lower()
                if isinstance(v, (dict, list)):
                    walk(v)
                    continue
                if kl in ("twentyfourhoursnow", "snow24hours", "snow_24", "twentyfourhour", "new_snow_24"):
                    found["snow_24h_in"] = num(v)
                elif kl in ("fortyeighthoursnow", "snow48hours"):
                    found["snow_48h_in"] = num(v)
                elif kl in ("sevendaysnow", "snow7days"):
                    found["snow_7d_in"] = num(v)
                elif kl in ("basedepth", "base", "snowbase") and found["base_in"] is None:
                    found["base_in"] = num(v)
        elif isinstance(node, list):
            for item in node:
                walk(item)

    walk(obj)
    if all(found[k] is None for k in found):
        return None
    found["status"] = status_from_lifts(found["lifts_open"], found["lifts_total"])
    return found


def fetch_snotel() -> tuple[list[dict], str | None]:
    stations = [
        ("874", "Wolf Creek Summit"),
        ("602", "Loveland Basin"),
        ("415", "Copper Mountain"),
        ("335", "Berthoud Summit"),
        ("1041", "Beaver Ck Village"),
        ("713", "Red Mountain Pass"),
    ]
    ids = "%7C".join(f"{sid}:CO:SNTL" for sid, _ in stations)
    # last 3 days so a missing today still has a prior day
    url = (
        "https://wcc.sc.egov.usda.gov/reportGenerator/view_csv/customMultipleStationReport/"
        f"daily/start_of_period/{ids}/-3,0/SNWD::value"
    )
    data, err, status = fetch(url, retries=2)
    if err or not data:
        return [], err or f"HTTP {status}"
    text = decode(data)
    rows = []
    as_of = None
    m = re.search(r"As of:\s*(.+)", text)
    if m:
        as_of = m.group(1).strip()
    reader = csv.reader(io.StringIO("\n".join(ln for ln in text.splitlines() if ln and not ln.startswith("#"))))
    header = None
    by_station: dict[str, list] = {}
    for row in reader:
        if not row:
            continue
        if row[0] == "Date":
            header = row
            continue
        if header is None or len(row) < 4:
            continue
        sid = row[1].strip()
        by_station.setdefault(sid, []).append(row)
    out = []
    for sid, fallback_name in stations:
        recs = by_station.get(sid) or []
        depth = None
        date = None
        name = fallback_name
        for rec in reversed(recs):
            val = num(rec[3]) if len(rec) > 3 else None
            if val is not None:
                depth = val
                date = rec[0].strip()
                if len(rec) > 2 and rec[2].strip():
                    name = rec[2].strip()
                break
        out.append(
            {
                "station_id": f"{sid}:CO:SNTL",
                "station_name": name,
                "depth_in": depth,
                "date": date,
                "as_of": as_of,
                "label": "station snow",
                "source": "USDA NRCS SNOTEL",
                "source_url": url,
            }
        )
    if not any(s["depth_in"] is not None for s in out):
        return out, "SNOTEL CSV had no snow-depth values"
    return out, None


def src(sid: str, url: str, ok: bool, error: str | None) -> dict:
    return {"id": sid, "url": url, "ok": ok, "error": error}


def apply_fields(resort: dict, parsed: dict) -> None:
    for key in (
        "status",
        "snow_24h_in",
        "snow_48h_in",
        "snow_7d_in",
        "base_in",
        "base_label",
        "lifts_open",
        "lifts_total",
        "reported_at",
        "reported_at_text",
        "data_url",
        "note",
    ):
        if key in parsed:
            resort[key] = parsed[key]


def has_any_value(resort: dict) -> bool:
    if resort.get("status"):
        return True
    return any(resort.get(k) is not None for k in NUM_FIELDS)


def mark_stale(resort: dict, previous: dict | None, attempted: str, error: str) -> None:
    if previous and has_any_value(previous):
        for key in (
            "status",
            "snow_24h_in",
            "snow_48h_in",
            "snow_7d_in",
            "base_in",
            "base_label",
            "lifts_open",
            "lifts_total",
            "source",
            "source_url",
            "data_url",
            "fetched_at",
            "reported_at",
            "reported_at_text",
            "note",
            "station_snow",
        ):
            if key in previous:
                resort[key] = previous[key]
        resort["stale"] = True
        prev_fetched = parse_dt(previous.get("fetched_at"))
        if prev_fetched:
            age = (now_mt() - prev_fetched.astimezone(MT)).total_seconds() / 3600
            resort["stale_age_hours"] = round(age, 1)
        else:
            resort["stale_age_hours"] = None
        resort["fetch_error"] = error
        resort["attempted_at"] = attempted
    else:
        resort["stale"] = False
        resort["stale_age_hours"] = None
        resort["fetch_error"] = error
        resort["attempted_at"] = attempted
        resort["fetched_at"] = None


def load_previous() -> dict:
    if not OUT.exists():
        return {}
    try:
        return json.loads(OUT.read_text())
    except Exception:
        return {}


def main() -> int:
    generated = now_mt()
    generated_iso = iso(generated)
    previous = load_previous()
    prev_by_id = {r.get("id"): r for r in previous.get("resorts") or [] if isinstance(r, dict)}
    source_status: list[dict] = []

    resorts: list[dict] = []

    def add(resort: dict, ok: bool, error: str | None, parsed: dict | None):
        if ok and parsed is not None:
            apply_fields(resort, parsed)
            resort["fetched_at"] = generated_iso
            resort["stale"] = False
            resort["stale_age_hours"] = None
            resort.pop("fetch_error", None)
        else:
            mark_stale(resort, prev_by_id.get(resort["id"]), generated_iso, error or "source failed")
        resorts.append(resort)

    # Winter Park / Steamboat — MtnPowder
    for rid, name, resort_id, page in (
        ("winter-park", "Winter Park", 5, "https://www.winterparkresort.com/the-mountain/mountain-report"),
        ("steamboat", "Steamboat", 6, "https://www.steamboat.com/the-mountain/mountain-report"),
    ):
        resort = blank_resort(rid, name, "MtnPowder", page)
        resort["live_refresh"] = f"mtnpowder:{resort_id}"
        parsed, err = fetch_mtnpowder_id(resort_id)
        source_status.append(src(f"mtnpowder-{resort_id}", f"https://mtnpowder.com/feed?resortId={resort_id}", parsed is not None, err))
        add(resort, parsed is not None, err, parsed)

    # Aspen four mountains
    aspen_results, aspen_status = fetch_aspen()
    source_status.extend(aspen_status)
    aspen_pages = {
        "Aspen Mountain": ("aspen-mountain", "https://www.aspensnowmass.com/four-mountains/weather"),
        "Snowmass": ("snowmass", "https://www.aspensnowmass.com/four-mountains/weather"),
        "Aspen Highlands": ("aspen-highlands", "https://www.aspensnowmass.com/four-mountains/weather"),
        "Buttermilk": ("buttermilk", "https://www.aspensnowmass.com/four-mountains/weather"),
    }
    for display, (rid, page) in aspen_pages.items():
        resort = blank_resort(rid, display, "Aspen Snowmass", page)
        parsed = aspen_results.get(display)
        ok = bool(parsed and parsed.get("ok"))
        err = None if ok else (parsed or {}).get("error", "Aspen feed failed")
        add(resort, ok, err, parsed if ok else None)

    # Copper / Eldora POWDR
    for rid, name, url, page in (
        (
            "copper",
            "Copper Mountain",
            "https://api.coppercolorado.com/api/v1/dor/agent-friendly/snow-reports",
            "https://www.coppercolorado.com/the-mountain/conditions-weather/snow-report/",
        ),
        (
            "eldora",
            "Eldora",
            "https://api.eldora.com/api/v1/dor/agent-friendly/snow-reports",
            "https://www.eldora.com/the-mountain/current-conditions/snow-report-weather/",
        ),
    ):
        resort = blank_resort(rid, name, "POWDR snow report", page)
        parsed, err = fetch_powdr(url)
        if parsed is not None:
            parsed["data_url"] = url
        source_status.append(src(rid, url, parsed is not None, err))
        add(resort, parsed is not None, err, parsed)

    # A-Basin: official header chip + MtnPowder mid-mountain for 48h/7d/base
    abasin = blank_resort("arapahoe-basin", "Arapahoe Basin", "Arapahoe Basin / MtnPowder", "https://www.arapahoebasin.com/snow-report/")
    page_data, page_err, _ = fetch("https://www.arapahoebasin.com/snow-report/")
    page_parsed = parse_abasin_page(decode(page_data)) if page_data and not page_err else None
    source_status.append(src("abasin-page", "https://www.arapahoebasin.com/snow-report/", page_parsed is not None, page_err if page_parsed is None else None))
    mp_parsed, mp_err = fetch_mtnpowder_named("Arapahoe Basin")
    source_status.append(src("mtnpowder-arapahoe-basin", "https://mtnpowder.com/feed?resortPath=arapahoe-basin", mp_parsed is not None, mp_err))
    if page_parsed is None and mp_parsed is None:
        add(abasin, False, page_err or mp_err or "A-Basin sources failed", None)
    else:
        merged = {}
        if mp_parsed:
            merged.update(mp_parsed)
        if page_parsed:
            # Official page chip wins for 24h and lifts.
            if page_parsed.get("snow_24h_in") is not None:
                merged["snow_24h_in"] = page_parsed["snow_24h_in"]
            if page_parsed.get("lifts_open") is not None:
                merged["lifts_open"] = page_parsed["lifts_open"]
                merged["lifts_total"] = page_parsed["lifts_total"]
            if page_parsed.get("status"):
                merged["status"] = page_parsed["status"]
        # OperatingStatus Closed on MtnPowder conflicts with open lifts on the official chip.
        if merged.get("lifts_open"):
            merged["status"] = "Open"
        if mp_parsed and mp_parsed.get("base_label") == "mid-mountain":
            merged["note"] = "48h, 7d, and base are MtnPowder mid-mountain values. 24h and lifts are from the official A-Basin header."
        merged["data_url"] = "https://www.arapahoebasin.com/snow-report/"
        add(abasin, True, None, merged)

    html_sources = [
        (
            "wolf-creek",
            "Wolf Creek",
            "Wolf Creek Ski Area",
            "https://wolfcreekski.com/snow-report/",
            parse_wolf,
        ),
        (
            "monarch",
            "Monarch",
            "Monarch Mountain",
            "https://skimonarch.com/conditions/",
            parse_monarch,
        ),
        (
            "loveland",
            "Loveland",
            "Loveland Ski Area",
            "https://skiloveland.com/snow-report/",
            parse_loveland,
        ),
        (
            "granby-ranch",
            "Granby Ranch",
            "Granby Ranch",
            "https://granbyranch.com/conditions/",
            parse_granby,
        ),
        (
            "purgatory",
            "Purgatory",
            "Purgatory Resort",
            "https://www.purgatory.ski/mountain/weather-conditions-webcams/",
            parse_purgatory,
        ),
        (
            "telluride",
            "Telluride",
            "Telluride Ski Resort",
            "https://tellurideskiresort.com/snow-report/",
            parse_telluride,
        ),
        (
            "sunlight",
            "Sunlight",
            "Sunlight Mountain Resort",
            "https://sunlightmtn.com/explore/mountain-status/",
            parse_sunlight,
        ),
        (
            "powderhorn",
            "Powderhorn",
            "Powderhorn Mountain Resort",
            "https://www.powderhorn.com/conditions/",
            parse_powderhorn,
        ),
        (
            "silverton",
            "Silverton",
            "Silverton Mountain",
            "https://silvertonmountain.com/mountain/snow-report/",
            parse_silverton,
        ),
    ]
    for rid, name, source, url, parser in html_sources:
        resort = blank_resort(rid, name, source, url)
        data, err, status = fetch(url)
        parsed = None
        if data and (err is None or (status and status < 400)):
            parsed = parser(decode(data))
            if parsed is None and err is None:
                err = "page fetched but expected snow-report markup was not found"
        elif err is None:
            err = f"HTTP {status}"
        if parsed is not None:
            parsed["data_url"] = url
        source_status.append(src(rid, url, parsed is not None, None if parsed is not None else err))
        add(resort, parsed is not None, err, parsed)

    # Ski Cooper — image report
    cooper = blank_resort("ski-cooper", "Ski Cooper", "Ski Cooper", "https://www.skicooper.com/snow-trail-report/")
    cdata, cerr, cstatus = fetch("https://www.skicooper.com/snow-trail-report/")
    cparsed = parse_cooper_page(decode(cdata)) if cdata else None
    if cparsed is not None:
        if cparsed.get("image_url"):
            cooper["source_url"] = cparsed["image_url"]
        cparsed["data_url"] = "https://www.skicooper.com/snow-trail-report/"
        source_status.append(src("ski-cooper", "https://www.skicooper.com/snow-trail-report/", True, "snow report is an image; numbers not parsed"))
        add(cooper, True, None, cparsed)
    else:
        source_status.append(src("ski-cooper", "https://www.skicooper.com/snow-trail-report/", False, cerr or "image report not found"))
        add(cooper, False, cerr or "Ski Cooper page failed", None)

    # Vail Resorts family
    vail_meta = {
        "vail": ("Vail", "https://www.vail.com/the-mountain/mountain-conditions/snow-and-weather-report.aspx"),
        "breckenridge": ("Breckenridge", "https://www.breckenridge.com/the-mountain/mountain-conditions/snow-and-weather-report.aspx"),
        "keystone": ("Keystone", "https://www.keystoneresort.com/the-mountain/mountain-conditions/snow-and-weather-report.aspx"),
        "beaver-creek": ("Beaver Creek", "https://www.beavercreek.com/the-mountain/mountain-conditions/snow-and-weather-report.aspx"),
        "crested-butte": ("Crested Butte", "https://www.skicb.com/the-mountain/mountain-conditions/snow-and-weather-report.aspx"),
    }
    for rid, urls in VAIL_URLS.items():
        name, page = vail_meta[rid]
        resort = blank_resort(rid, name, "Vail Resorts", page)
        parsed = None
        err = None
        used = None
        for url in urls:
            data, ferr, status = fetch(url, retries=1)
            html = decode(data)
            candidate = parse_vail_html(html) if html else None
            if candidate is not None:
                parsed = candidate
                used = url
                break
            if ferr:
                err = ferr
            elif "access denied" in html.lower():
                err = f"HTTP {status} Access Denied"
            elif "cannot process your request" in html.lower():
                err = "reservations page: The system cannot process your request"
            elif status and status >= 400:
                err = f"HTTP {status}"
            else:
                err = "no TerrainStatusFeed or snowReportData JSON in page"
        source_status.append(src(rid, used or urls[0], parsed is not None, None if parsed is not None else err))
        if parsed is not None:
            parsed["data_url"] = used
        add(resort, parsed is not None, err, parsed)

    # SNOTEL station snow, labeled separately from resort base.
    snotel, snotel_err = fetch_snotel()
    source_status.append(
        src(
            "snotel",
            "https://wcc.sc.egov.usda.gov/reportGenerator/view_csv/customMultipleStationReport/",
            snotel_err is None,
            snotel_err,
        )
    )
    station_for = {
        "wolf-creek": "874:CO:SNTL",
        "loveland": "602:CO:SNTL",
        "copper": "415:CO:SNTL",
        "winter-park": "335:CO:SNTL",
        "beaver-creek": "1041:CO:SNTL",
        "silverton": "713:CO:SNTL",
    }
    by_sid = {s["station_id"]: s for s in snotel}
    for resort in resorts:
        sid = station_for.get(resort["id"])
        if not sid or sid not in by_sid:
            continue
        st = by_sid[sid]
        if st.get("depth_in") is None and resort.get("station_snow"):
            continue
        resort["station_snow"] = {
            "label": "station snow",
            "station_id": st["station_id"],
            "station_name": st["station_name"],
            "depth_in": st["depth_in"],
            "date": st["date"],
            "source": "USDA NRCS SNOTEL",
        }

    def sort_key(r):
        v = r.get("snow_24h_in")
        missing = v is None
        return (missing, -(v or 0), r.get("name") or "")

    resorts.sort(key=sort_key)

    payload = {
        "schema": 1,
        "generated_at": generated_iso,
        "timezone": "America/Denver",
        "sort": "snow_24h_in descending; missing 24h last",
        "resorts": resorts,
        "snotel": snotel,
        "source_status": source_status,
    }
    OUT.write_text(json.dumps(payload, indent=2) + "\n")
    ok_n = sum(1 for s in source_status if s["ok"])
    print(f"wrote {OUT} generated_at={generated_iso} sources_ok={ok_n}/{len(source_status)}")
    for s in source_status:
        flag = "ok" if s["ok"] else "FAIL"
        extra = f" ({s['error']})" if s.get("error") else ""
        print(f"  {flag:4} {s['id']}{extra}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
