"""Package a reviewed Git commit as two standalone plugin archives (Python 3.9+).

Run from the repository root. No network calls, tag changes or uploads.
"""

import argparse
import hashlib
import io
import json
from pathlib import Path
import re
import subprocess
import zipfile


def git(*args):
    return subprocess.check_output(["git", *args])


def package(source, prefix, language, version, folder):
    name = "coding-orchestra" + ("-tr" if language == "tr" else "")
    guide = source.read(f"docs/archives/{language}.md")
    if len(guide.decode("utf-8").split()) < 40:
        raise ValueError(f"Incomplete {language} archive guide")
    files = {"LICENSE": source.read("LICENSE"), "README.md": guide}
    for entry in source.infolist():
        if entry.is_dir() or not entry.filename.startswith(prefix):
            continue
        path = entry.filename[len(prefix):]
        if path.startswith(("skills/", "templates/")) or path in (
            ".claude-plugin/plugin.json", ".claude-plugin/icon.png", "plugin.json"
        ):
            if entry.external_attr >> 28 == 10:
                raise ValueError(f"Cannot package a symlink: {path}")
            files[path] = source.read(entry)
    for manifest in ("plugin.json", ".claude-plugin/plugin.json"):
        data = json.loads(files[manifest])
        if data["name"] != name or data["version"] != version:
            raise ValueError(f"Wrong name or version in {prefix}{manifest}")
    skills = [f for f in files if re.fullmatch(r"skills/[^/]+/SKILL\.md", f)]
    if len(skills) != 7 or not files[".claude-plugin/icon.png"]:
        raise ValueError(f"Incomplete {language} package")
    for skill in skills:
        if f'  version: "{version}"' not in files[skill].decode().splitlines():
            raise ValueError(f"Version mismatch in {skill}")

    dest = folder / f"coding-orchestra-{language}-v{version}.zip"
    with zipfile.ZipFile(dest, "x") as out:
        for path, content in sorted(files.items()):
            # Fixed timestamps, permissions and path order keep repeat runs comparable.
            info = zipfile.ZipInfo(path)
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            out.writestr(info, content, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    with zipfile.ZipFile(dest) as built:
        if set(built.namelist()) != set(files) or any(built.read(k) != v for k, v in files.items()):
            raise ValueError(f"Content mismatch in {dest.name}")
    return f"{hashlib.sha256(dest.read_bytes()).hexdigest()}  {dest.name}\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ref", help="commit or tag to read")
    parser.add_argument("output", type=Path, help="a new directory")
    args = parser.parse_args()
    commit = git("rev-parse", "--verify", "--end-of-options", args.ref + "^{commit}").decode().strip()
    with zipfile.ZipFile(io.BytesIO(git("archive", "--format=zip", commit))) as source:
        version = json.loads(source.read("plugin.json"))["version"]
        if not re.fullmatch(r"\d+\.\d+\.\d+", version):
            raise ValueError("Expected a stable release version")
        args.output.mkdir(parents=True, exist_ok=False)
        rows = [package(source, root, lang, version, args.output)
                for root, lang in (("", "en"), ("locales/tr/", "tr"))]
    (args.output / "SHA256SUMS").write_bytes("".join(rows).encode())
    print(commit, *rows, sep="\n")


if __name__ == "__main__":
    main()
