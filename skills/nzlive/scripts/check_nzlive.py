#!/usr/bin/env python3
"""Check a page folder or ZIP against the NZLive rules, and optionally pack it.

  python check_nzlive.py my-page/ --zip my-page.zip
  python check_nzlive.py my-page.zip

Exit code 0: NotZ will accept it. Exit code 1: there are errors to fix.
Needs only the Python standard library.
"""
import argparse
import base64
import json
import re
import sys
import zipfile
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlparse

ZIP_BYTES = 2 * 1024 * 1024
EXPANDED_BYTES = 3 * 1024 * 1024
STORED_BYTES = 3840 * 1024
PAGE_BYTES = 4 * 1024 * 1024
ENTRIES = 64
CDN = {"cdn.jsdelivr.net", "unpkg.com", "cdnjs.cloudflare.com", "cdn.tailwindcss.com",
       "fonts.googleapis.com", "fonts.gstatic.com"}
BINARY = {"png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg", "webp": "image/webp", "gif": "image/gif",
          "avif": "image/avif", "svg": "image/svg+xml", "woff": "font/woff", "woff2": "font/woff2"}
KEPT = set(BINARY) | {"html", "htm", "css", "js", "mjs", "json", "csv", "tsv", "txt"}
SKIP = {".DS_Store", "Thumbs.db", "desktop.ini"}
BASE = "https://project.invalid/"

# Things that load fine in a browser tab and fail in the NZLive viewer.
CODE = [
    (r"(?<![\w.$])(?:window\.)?(?:alert|confirm|prompt)\s*\(", "alert/confirm/prompt show nothing in NZLive; use a message or <dialog> in the page"),
    (r"(?<![\w.$])eval\s*\(|new\s+Function\s*\(", "eval and new Function are blocked"),
    (r"\bindexedDB\b", "indexedDB is blocked; use localStorage"),
    (r"document\.cookie", "cookies are blocked; use localStorage"),
    (r"\bXMLHttpRequest\b", "XMLHttpRequest fails, even for packaged files; use fetch()"),
    (r"history\.(?:pushState|replaceState)", "history.pushState throws; use sections, #hash links or separate HTML files"),
    (r"createObjectURL", "pictures from blob: addresses do not appear; use a data: address"),
    (r"window\.open\s*\(", "window.open is blocked"),
    (r"navigator\.(?:clipboard|geolocation|mediaDevices|serviceWorker)", "clipboard, location, camera and service workers are blocked"),
    (r"(?:fetch|WebSocket|EventSource)\s*\(\s*[`'\"](?:https?:|wss?:|//)", "the page has no network access; put the data in the ZIP"),
    (r"new\s+Audio\s*\(", "audio files do not play"),
    (r"""(?m)^\s*import\s+(?:[^'"\n]*?from\s*)?['"]\.{0,2}/|\bimport\s*\(\s*['"]\.{0,2}/""", "packaged scripts cannot import each other; use one classic script"),
]


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.refs, self.tags, self.code, self._buf, self.viewport = [], [], [], None, False

    def handle_starttag(self, tag, attrs):
        a = {k: v or "" for k, v in attrs}
        self.tags.append((tag, a))
        if tag in ("script", "img") and a.get("src"):
            self.refs.append((tag, a["src"]))
        if tag == "link" and "stylesheet" in a.get("rel", "").split() and a.get("href"):
            self.refs.append((tag, a["href"]))
        if tag == "meta" and a.get("name", "").lower() == "viewport":
            self.viewport = True
        if tag in ("script", "style"):
            self._buf = [tag, ""]
        for name, value in a.items():
            if name.startswith("on"):
                self.code.append(("script", value))

    handle_startendtag = handle_starttag

    def handle_data(self, data):
        if self._buf:
            self._buf[1] += data

    def handle_endtag(self, tag):
        if self._buf and tag == self._buf[0]:
            self.code.append(tuple(self._buf))
            self._buf = None


def ext(path):
    return path.rsplit("/", 1)[-1].rsplit(".", 1)[-1].lower() if "." in path.rsplit("/", 1)[-1] else ""


def valid_path(path):
    return (len(path) <= 256 and not re.search(r"[\\:%?#\x00-\x1f]", path)
            and all(p and p not in (".", "..", "__proto__", "constructor", "prototype") for p in path.split("/")))


def kib(n):
    return f"{n / 1024:.0f} KiB"


def read_folder(folder):
    files = {}
    for p in sorted(folder.rglob("*")):
        rel = p.relative_to(folder).as_posix()
        if p.is_file() and p.name not in SKIP and not any(part.startswith(".") for part in rel.split("/")):
            files[rel] = p.read_bytes()
    return files


def read_zip(path, errors):
    files, count, size, seen = {}, 0, 0, set()
    with zipfile.ZipFile(path) as z:
        for info in z.infolist():
            count += 1
            size += info.file_size
            if size > EXPANDED_BYTES:
                break
            name = info.filename.rstrip("/")
            if not valid_path(name) or name in seen:
                errors.append(f"{info.filename}: file name is not allowed (no \\ : % ? # or .., no duplicates)")
                continue
            seen.add(name)
            if not info.is_dir() and not name.startswith("__MACOSX/"):
                files[name] = z.read(info)
    if count > ENTRIES:
        errors.append(f"{count} entries in the ZIP, the limit is {ENTRIES} (folders count too)")
    if size > EXPANDED_BYTES:
        errors.append(f"more than {kib(EXPANDED_BYTES)} when unpacked")
    return files


def check(raw):
    errors, warnings = [], []
    for path in raw:
        if not valid_path(path):
            errors.append(f"{path}: file name is not allowed (no \\ : % ? # or ..)")
    size = sum(len(b) for b in raw.values())
    if size > EXPANDED_BYTES:
        errors.append(f"{kib(size)} unpacked, the limit is {kib(EXPANDED_BYTES)}")
    dropped = [p for p in raw if ext(p) not in KEPT]
    if dropped:
        warnings.append("NotZ drops these files: " + ", ".join(dropped[:8]) + (" ..." if len(dropped) > 8 else ""))
    files = {p: b for p, b in raw.items() if ext(p) in KEPT}

    entries = [p for p in files if re.search(r"(?:^|/)index\.html?$", p, re.I)]
    entry = next((p for p in entries if "/" not in p), entries[0] if len(entries) == 1 else None)
    if not entry:
        source = any(re.search(r"(?:^|/)(?:package\.json|vite\.config\.[^/]+)$|\.[jt]sx$", p) for p in raw)
        errors.append("this is a source project; build it and pack the output" if source
                      else "index.html is missing from the top of the package" + (" (several folders have one)" if entries else ""))
        return errors, warnings, None
    if "/" in entry:
        warnings.append(f"index.html is inside a folder ({entry}); the top of the ZIP is safer")
    root = entry.rsplit("/", 1)[0] + "/" if "/" in entry else ""

    text, stored = {}, {}
    for path, data in files.items():
        mime = BINARY.get(ext(path))
        if mime:
            stored[path] = f"data:{mime};base64," + base64.b64encode(data).decode()
        else:
            text[path] = data.decode("utf-8", "replace")
            stored[path] = text[path]
            if "\ufffd" in text[path]:
                warnings.append(f"{path}: not saved as UTF-8, special letters will break")
    total = len(json.dumps({"entry": entry, "files": stored}, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c").encode()) + 18
    if total > STORED_BYTES:
        errors.append(f"{kib(total)} once stored, the limit is {kib(STORED_BYTES)}; compress the pictures")

    def local(ref, page):
        key = unquote(urlparse(urljoin(BASE + page, ref)).path[1:])
        if key in files:
            return key
        return root + key if ref.startswith("/") and root + key in files else None

    def scan(where, code):
        clean = re.sub(r"/\*.*?\*/|(?<!:)//[^\n]*", "", code, flags=re.S)
        for pattern, message in CODE:
            if re.search(pattern, clean):
                warnings.append(f"{where}: {message}")

    for path, body in text.items():
        if re.search(r"""\b(?:import\s*\(|from\b|import\b|fetch\s*\(|new\s+(?:WebSocket|EventSource)\s*\()\s*['"\x60](?:https?:|wss?:|\/\/|data:)|\b(?:eval|Function)\s*\(\s*(?:window\.)?atob\s*\(|\bnavigator\.sendBeacon\s*\(""", body, re.I):
            errors.append(f"{path}: blocked network or encoded script operation; keep code and data local")
        if ext(path) in ("js", "mjs"):
            scan(path, body)
        if ext(path) == "css" and re.search(r"@import\s+(?:url\()?\s*['\"]?(?!https:)", body):
            warnings.append(f"{path}: @import of a packaged stylesheet is ignored; link it from the HTML")
        if ext(path) not in ("html", "htm"):
            continue
        page = Page()
        page.feed(body)
        used = len(body)
        for tag, ref in page.refs:
            if tag == "img" and ref.startswith("data:"):
                continue
            if re.search(r"\.(?:tsx?|jsx)(?:[?#]|$)", ref, re.I):
                errors.append(f"{path}: {ref} is source code; build the project first")
                continue
            url = urlparse(urljoin(BASE + path, ref))
            if url.scheme == "https" and url.hostname in CDN and tag == "link":
                warnings.append(f"{path}: {url.hostname} is allowed but needs the internet; put the file in the ZIP to work offline")
                continue
            if url.netloc != "project.invalid":
                errors.append(f"{path}: {ref} is on another website; put the file in the ZIP")
                continue
            key = local(ref, path)
            if not key:
                near = next((p for p in files if p.lower() == unquote(url.path[1:]).lower()), None)
                errors.append(f"{path}: {ref} is not in the package" + (f" (did you mean {near}? capital letters count)" if near else ""))
            else:
                used += len(stored[key])
        if used > PAGE_BYTES:
            errors.append(f"{path}: loads {kib(used)}, the viewer stops at {kib(PAGE_BYTES)}; use fewer or smaller pictures")
        for kind, code in page.code:
            if kind == "script":
                scan(path, code)
        names = {t for t, _ in page.tags}
        for tag in sorted(names & {"iframe", "object", "embed", "base"}):
            warnings.append(f"{path}: <{tag}> is removed by NotZ")
        for tag in sorted(names & {"audio", "video"}):
            warnings.append(f"{path}: <{tag}> files do not play in NZLive")
        if any(t == "a" and re.match(r"(?:https?:)?//", a.get("href", "")) for t, a in page.tags):
            warnings.append(f"{path}: links to other websites are turned off; show the address as text")
        if not page.viewport:
            warnings.append(f"{path}: add <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">")
    return errors, list(dict.fromkeys(warnings)), entry


def main():
    parser = argparse.ArgumentParser(description="Check a page for NZLive and pack it as a ZIP.")
    parser.add_argument("source", type=Path, help="page folder or ZIP file")
    parser.add_argument("--zip", type=Path, metavar="OUT", help="write the ZIP here when there are no errors")
    args = parser.parse_args()
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    pre = []
    if args.source.is_dir():
        raw = read_folder(args.source)
        if len(raw) > ENTRIES:
            pre.append(f"{len(raw)} files, the limit is {ENTRIES}")
    elif zipfile.is_zipfile(args.source):
        if args.source.stat().st_size > ZIP_BYTES:
            pre.append(f"the ZIP is {kib(args.source.stat().st_size)}, the limit is {kib(ZIP_BYTES)}")
        raw = read_zip(args.source, pre)
    else:
        sys.exit(f"{args.source} is not a folder or a ZIP file")
    errors, warnings, entry = check(raw)
    errors = pre + errors

    if args.zip and not errors:
        with zipfile.ZipFile(args.zip, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
            for path, data in raw.items():
                if ext(path) in KEPT:
                    z.writestr(path, data)
        if args.zip.stat().st_size > ZIP_BYTES:
            errors.append(f"the ZIP is {kib(args.zip.stat().st_size)}, the limit is {kib(ZIP_BYTES)}; compress the pictures")
            args.zip.unlink()

    for e in errors:
        print("ERROR  ", e)
    for w in warnings:
        print("WARNING", w)
    if errors:
        print(f"\nNot ready: {len(errors)} error(s) to fix.")
        return 1
    print(f"\nReady for NZLive: {entry}, {len(raw)} files, {kib(sum(map(len, raw.values())))} unpacked.")
    if args.zip:
        print(f"Wrote {args.zip} ({kib(args.zip.stat().st_size)}).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
