#!/usr/bin/env python3
"""Fetch the latest GitHub release of each product and write _data/releases.json.

Runs in the "Update site data" workflow. Uses only the standard library.

    python3 .github/scripts/fetch_releases.py
    python3 .github/scripts/fetch_releases.py --fixtures DIR   # read DIR/<key>.json instead (for testing)

A product whose release cannot be read keeps its previous entry, so a GitHub
hiccup never removes version info from the site. Exits non-zero only if no
product could be read at all.
"""
import argparse
import datetime
import json
import os
import re
import sys
import urllib.request

PRODUCTS = [
    {"key": "redpather", "repo": "selimerdinc/redPather", "name": "Red Pather"},
    {"key": "scryno", "repo": "selimerdinc/scryno", "name": "Scryno"},
]
OUTPUT = os.path.join(os.path.dirname(__file__), "..", "..", "_data", "releases.json")
ASSET_PREFERENCE = (".dmg", ".zip", ".pkg")
MONTHS_TR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
             "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"]
SEMVER = re.compile(r"\d+\.\d+(?:\.\d+)?")


def fetch_latest(repo):
    req = urllib.request.Request(
        f"https://api.github.com/repos/{repo}/releases/latest",
        headers={"Accept": "application/vnd.github+json", "User-Agent": "site-data-updater"},
    )
    token = os.environ.get("GITHUB_TOKEN")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.load(resp)


def extract_version(release):
    """Prefer a version in the tag (v1.3.3), else in the title ("Scryno 1.0.12")."""
    for text in (release.get("tag_name") or "", release.get("name") or ""):
        m = SEMVER.search(text)
        if m:
            return m.group(0)
    return (release.get("tag_name") or "").lstrip("v")


def extract_title(release, product_name, version):
    """The release title minus the product name, tag and version, if anything is left."""
    title = release.get("name") or ""
    for noise in (product_name, release.get("tag_name") or "", "v" + version, version):
        if noise:
            title = re.sub(re.escape(noise), "", title, flags=re.I)
    title = title.strip(" -–—:|()[]")
    return title or None


def pick_asset(assets):
    for ext in ASSET_PREFERENCE:
        for asset in assets or []:
            if asset.get("name", "").lower().endswith(ext):
                return asset
    return None


def to_entry(product, release):
    version = extract_version(release)
    published = release.get("published_at") or release.get("created_at")
    dt = datetime.datetime.fromisoformat(published.replace("Z", "+00:00")) if published else None
    asset = pick_asset(release.get("assets"))
    entry = {
        "version": version,
        "tag": release.get("tag_name"),
        "title": extract_title(release, product["name"], version),
        "url": release.get("html_url") or f"https://github.com/{product['repo']}/releases/latest",
        "date": dt.date().isoformat() if dt else None,
        "date_tr": f"{dt.day} {MONTHS_TR[dt.month - 1]} {dt.year}" if dt else None,
        "asset_name": asset.get("name") if asset else None,
        "asset_url": asset.get("browser_download_url") if asset else None,
        "size_mb": round(asset["size"] / 1_000_000) if asset and asset.get("size") else None,
    }
    if not entry["url"].startswith("https://") or (entry["asset_url"] and not entry["asset_url"].startswith("https://")):
        raise ValueError("unexpected URL in release data")
    return entry


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--fixtures", help="directory with <key>.json release payloads (testing)")
    ap.add_argument("--output", default=OUTPUT)
    args = ap.parse_args()

    try:
        with open(args.output, encoding="utf-8") as f:
            data = json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        data = {}

    updated = 0
    for product in PRODUCTS:
        try:
            if args.fixtures:
                with open(os.path.join(args.fixtures, product["key"] + ".json"), encoding="utf-8") as f:
                    release = json.load(f)
            else:
                release = fetch_latest(product["repo"])
            data[product["key"]] = to_entry(product, release)
            updated += 1
            print(f"{product['name']}: {data[product['key']]['version']}")
        except Exception as exc:  # keep the previous entry for this product
            print(f"{product['name']}: could not read latest release ({exc}); keeping previous data", file=sys.stderr)

    if not updated:
        sys.exit("No release could be read; leaving data untouched.")

    with open(args.output, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")


if __name__ == "__main__":
    main()
