"""Build Graybox's continuous reader edition using repository-relative images."""

from pathlib import Path
import re

BASE = Path(__file__).resolve().parent
ROOT = BASE.parents[1]
OUTPUT = ROOT / "GRAYBOX.md"
CHAPTERS = (
    "01-discipline-and-agency.md",
    "02-screen-and-cloud.md",
    "03-doubles-and-territories.md",
    "04-representation-and-situated-worlds.md",
    "05-architecture-drawing-and-worldmaking.md",
    "06-time-and-unfinished.md",
    "07-strangeness-and-address.md",
    "08-fragments-and-open-claims.md",
)
PARTS = {
    0: "我们怎样被塑造",
    3: "我们怎样组织和建造世界",
    5: "作品怎样交出，又怎样继续",
}
IMAGE = re.compile(r"!\[([^\]\n]*)\]\(<?([^\n)>]+)>?\)")


def image_for_book(match):
    asset = (BASE / match[2]).resolve()
    relative = asset.relative_to(ROOT)
    if not asset.is_file():
        raise ValueError(f"Missing image: {relative}")
    return f"![{match[1]}]({relative.as_posix()})"


def build():
    sections = [(BASE / "00-preface.md").read_text(encoding="utf-8-sig").strip()]
    for index, filename in enumerate(CHAPTERS):
        text = (BASE / filename).read_text(encoding="utf-8-sig").strip()
        if "## 写作依据" in text or re.search(r"〔\d+〕", text):
            raise ValueError(f"Editorial notes remain in {filename}")
        if index in PARTS:
            sections.append("## " + PARTS[index])
        text = IMAGE.sub(image_for_book, text)
        sections.append(re.sub(r"^(#{1,4}) ", r"##\1 ", text, flags=re.M))
    book = "\n\n---\n\n".join(sections) + "\n"
    if re.search(r"(?<!!)\[[^\]\n]+\]\(", book):
        raise ValueError("Reader edition must not depend on document links")
    if "\ufffd" in book or re.search(r"[A-Za-z]:[/\\]", book):
        raise ValueError("Unexpected replacement character or machine-specific path")
    OUTPUT.write_text(book, encoding="utf-8")
    print(f"Built {OUTPUT.name}: {len(CHAPTERS)} complete chapters.")


if __name__ == "__main__":
    build()
