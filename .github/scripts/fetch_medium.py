#!/usr/bin/env python3
"""Fetch the latest Medium posts and write them to _data/articles.json.

Runs in the "Update Medium articles" workflow. Uses only the standard library.

    python3 .github/scripts/fetch_medium.py              # fetch from Medium
    python3 .github/scripts/fetch_medium.py --file feed.xml  # parse a saved feed (for testing)

Exits non-zero (and leaves the data file untouched) if the feed cannot be read
or contains no posts, so a broken feed never empties the section.
"""
import argparse
import email.utils
import html
import html.parser
import json
import os
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET

USERNAME = "selimerdinc"
FEED_URL = f"https://medium.com/feed/@{USERNAME}"
OUTPUT = os.path.join(os.path.dirname(__file__), "..", "..", "_data", "articles.json")
MAX_ARTICLES = 9
MAX_TAGS = 3
DESCRIPTION_LENGTH = 150
MONTHS_TR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
             "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"]
CONTENT_NS = "{http://purl.org/rss/1.0/modules/content/}encoded"


class _TextExtractor(html.parser.HTMLParser):
    """Collects visible text, skipping figure captions and code-free noise."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []
        self._skip = 0

    def handle_starttag(self, tag, attrs):
        if tag in ("figure", "figcaption", "script", "style"):
            self._skip += 1

    def handle_endtag(self, tag):
        if tag in ("figure", "figcaption", "script", "style") and self._skip:
            self._skip -= 1
        elif tag in ("p", "h1", "h2", "h3", "h4", "li", "blockquote", "br"):
            self.parts.append(" ")

    def handle_data(self, data):
        if not self._skip:
            self.parts.append(data)


def html_to_text(markup):
    parser = _TextExtractor()
    parser.feed(markup or "")
    return re.sub(r"\s+", " ", "".join(parser.parts)).strip()


def truncate(text, length=DESCRIPTION_LENGTH):
    if len(text) <= length:
        return text
    return text[:length].strip() + "..."


def format_date_tr(dt):
    return f"{dt.day} {MONTHS_TR[dt.month - 1]} {dt.year}"


def parse_feed(xml_bytes):
    root = ET.fromstring(xml_bytes)
    articles = []
    for item in root.iter("item"):
        title = (item.findtext("title") or "").strip()
        link = (item.findtext("link") or "").strip().split("?")[0]
        if not title or not link.startswith("https://"):
            continue
        dt = email.utils.parsedate_to_datetime(item.findtext("pubDate"))
        content = item.findtext(CONTENT_NS) or item.findtext("description") or ""
        tags = [c.text.strip() for c in item.findall("category") if c.text][:MAX_TAGS]
        articles.append({
            "title": html.unescape(title),
            "link": link,
            "date": dt.date().isoformat(),
            "date_tr": format_date_tr(dt),
            "description": truncate(html_to_text(content)),
            "tags": tags,
        })
    articles.sort(key=lambda a: a["date"], reverse=True)
    return articles[:MAX_ARTICLES]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--file", help="parse a saved feed instead of downloading it")
    ap.add_argument("--output", default=OUTPUT)
    args = ap.parse_args()

    if args.file:
        with open(args.file, "rb") as f:
            data = f.read()
    else:
        req = urllib.request.Request(FEED_URL, headers={"User-Agent": "Mozilla/5.0 (site-feed-updater)"})
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = resp.read()

    articles = parse_feed(data)
    if not articles:
        sys.exit("No articles found in feed; leaving existing data untouched.")

    with open(args.output, "w", encoding="utf-8") as f:
        json.dump(articles, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f"Wrote {len(articles)} articles to {os.path.normpath(args.output)}")


if __name__ == "__main__":
    main()
