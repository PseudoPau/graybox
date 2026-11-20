"""Build the exhibition's complete reader content from the existing eight essays.

Only the reader edition is included. Editorial records and local working data
remain outside the public assets. Run with Python 3 from any working directory.
"""

from pathlib import Path
import hashlib
import html
import json
import re
import shutil


WORKSPACE = Path(__file__).resolve().parents[2]
SOURCE = WORKSPACE / "texts" / "graybox"
OUTPUT = WORKSPACE / "graybox-mvp" / "public" / "exhibition"
IMAGE_SOURCE = WORKSPACE / "assets" / "event-coordinate-map.png"
IMAGE_TARGET = "assets/event-coordinate-map.png"
CHAPTER_FILES = (
    "01-discipline-and-agency.md",
    "02-screen-and-cloud.md",
    "03-doubles-and-territories.md",
    "04-representation-and-situated-worlds.md",
    "05-architecture-drawing-and-worldmaking.md",
    "06-time-and-unfinished.md",
    "07-strangeness-and-address.md",
    "08-fragments-and-open-claims.md",
)
IMAGE = re.compile(r"!\[([^\]\n]*)\]\(<?([^\n)>]+)>?\)")


def inline(text):
    """Escape raw HTML before handling the limited Markdown used in the essays."""
    escaped = html.escape(text, quote=True)
    escaped = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", escaped)
    escaped = re.sub(r"(?<!\*)\*([^*]+)\*(?!\*)", r"<em>\1</em>", escaped)
    return escaped


def body_html(markdown):
    blocks = re.split(r"\n\s*\n", markdown.strip())
    assert blocks[0].startswith("# ")
    rendered = []
    paragraphs = []
    for block in blocks[1:]:
        image = IMAGE.fullmatch(block)
        if image:
            if Path(image[2]).name not in (IMAGE_SOURCE.name, "Statement_I am the Absolute Center of the World-01.png"):
                raise ValueError(f"Unmapped reader image: {image[2]}")
            rendered.append(
                '<figure class="essay-figure"><img src="'
                + IMAGE_TARGET
                + '" alt="'
                + html.escape(image[1], quote=True)
                + '" loading="lazy" decoding="async"></figure>'
            )
        elif block.startswith("## "):
            rendered.append("<h2>" + inline(block[3:]) + "</h2>")
        else:
            if re.search(r"(?<!!)\[[^\]\n]+\]\(", block):
                raise ValueError("Reader content must not depend on document links")
            rendered.append("<p>" + inline(block).replace("\n", "<br>") + "</p>")
            paragraphs.append(block)
    if not paragraphs:
        raise ValueError("Missing chapter prose")
    return "\n".join(rendered), paragraphs[0]


def read_directory():
    directory = (SOURCE / "00-preface.md").read_text(encoding="utf-8-sig")
    entries = []
    group = None
    lines = directory.splitlines()
    for index, line in enumerate(lines):
        if line.startswith("### "):
            group = line[4:]
        elif line.startswith("#### "):
            match = re.fullmatch(r"#### (\d\d) · (.+)", line)
            if not match:
                raise ValueError(f"Unexpected directory entry: {line}")
            question = next(text.strip() for text in lines[index + 1:] if text.strip())
            entries.append({"number": int(match[1]), "title": match[2], "question": question, "group": group})
    assert [entry["number"] for entry in entries] == list(range(1, 9))
    assert all(entry["group"] for entry in entries)
    return entries


def build():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    (OUTPUT / "assets").mkdir(exist_ok=True)
    chapters = []
    for index, (filename, entry) in enumerate(zip(CHAPTER_FILES, read_directory(), strict=True)):
        source = (SOURCE / filename).read_text(encoding="utf-8-sig")
        if "## 写作依据" in source or re.search(r"〔\d+〕", source):
            raise ValueError(f"Editorial notes found in reader chapter: {filename}")
        rendered, excerpt = body_html(source)
        chapters.append({
            "id": f"chapter-{index + 1:02d}",
            "index": index,
            "title": entry["title"],
            "question": entry["question"],
            "bodyHtml": rendered,
            "excerpt": excerpt,
            "group": entry["group"],
        })

    # These are the author's current research questions, not attributed quotations
    # from outside authors. The event-map description follows the fourth essay.
    references = [
        {
            "id": "reference-visibility",
            "title": "观看与可见性",
            "body": "当前研究问题：系统选择呈现什么，如何改变人的理解与行动？文集第二篇从镜头、画面和画外展开；第四篇的原作事件坐标图，以作者的位置为原点，将家、航班、毕业与公共历史放进同一组距离、方向和时间关系。",
            "chapters": [1, 3, 6, 7],
        },
        {
            "id": "reference-doubles",
            "title": "替身与记忆",
            "body": "当前研究问题：AI 根据记录形成的“我”，如何接受我的纠正？文集第三篇区分过去的记录、现在的自述，以及记录仍在产生的影响。原作中的替身故事讨论共同的记忆与不同的生命尺度。",
            "chapters": [2, 5, 7],
        },
        {
            "id": "reference-creation",
            "title": "工具与创作",
            "body": "当前研究问题：工具提供的默认形式，怎样影响我最终想做什么？文集第一篇讨论创作者如何被制作条件塑造；第五篇从好奇柜展开，讨论不同材料如何共同存在，又因邻近而获得新的关系。",
            "chapters": [0, 3, 4],
        },
        {
            "id": "reference-unfinished",
            "title": "时间与未完成",
            "body": "当前研究问题：尚未明确的意图能否被保留？系统何时应该行动、等待或遗忘？文集第六篇讨论作品如何暂时交出，又怎样容纳继续变化；第八篇追问已经形成的表达仍留下了什么。",
            "chapters": [4, 5, 6, 7],
        },
    ]
    data = {"version": "0.6", "chapters": chapters, "references": references}
    encoded = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    if "D:/" in encoded or "E:/" in encoded or "\ufffd" in encoded:
        raise ValueError("Machine-specific path or replacement character in public content")
    (OUTPUT / "content.json").write_text(encoded, encoding="utf-8", newline="\n")
    shutil.copyfile(IMAGE_SOURCE, OUTPUT / IMAGE_TARGET)
    assert hashlib.sha256(IMAGE_SOURCE.read_bytes()).digest() == hashlib.sha256((OUTPUT / IMAGE_TARGET).read_bytes()).digest()
    for source, target in (
        (OUTPUT / "assets/original-poster.jpg", "original-poster.jpg"),
        (OUTPUT / "assets/manual-page-9.png", "manual-page-9.png"),
    ):
        destination = OUTPUT / "assets" / target
        if source.resolve() != destination.resolve():
            shutil.copyfile(source, destination)
        assert hashlib.sha256(source.read_bytes()).digest() == hashlib.sha256(destination.read_bytes()).digest()
    print(f"Built {len(chapters)} complete chapters, {len(references)} reference groups, and 3 verified source images.")
    print(f"Chapter HTML characters: {[len(chapter['bodyHtml']) for chapter in chapters]}")


if __name__ == "__main__":
    build()
