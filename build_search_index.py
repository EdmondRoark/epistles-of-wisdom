"""Regenerate the reader's search index from the English epistle pages."""

import json
from html.parser import HTMLParser
from pathlib import Path


class EpistlePage(HTMLParser):
    def __init__(self):
        super().__init__()
        self.title = ""
        self.paragraphs = []
        self.in_article = False
        self.capture = None
        self.text = []

    def handle_starttag(self, tag, attributes):
        attributes = dict(attributes)
        if tag == "article":
            self.in_article = True
        elif tag == "h1":
            self.capture = (tag, None)
        elif tag == "p" and self.in_article:
            if "source-title" not in attributes.get("class", "").split():
                self.capture = (tag, attributes.get("id"))
        elif tag == "br" and self.capture:
            self.text.append(" ")

    def handle_data(self, data):
        if self.capture:
            self.text.append(data)

    def handle_endtag(self, tag):
        if tag == "article":
            self.in_article = False
        if self.capture is None or tag != self.capture[0]:
            return

        text = " ".join("".join(self.text).split())
        if tag == "h1":
            self.title = text
        else:
            self.paragraphs.append((self.capture[1], text))
        self.capture = None
        self.text.clear()


def search_entry(path, number):
    page = EpistlePage()
    page.feed(path.read_text(encoding="utf-8"))
    if not page.title or not page.paragraphs:
        raise ValueError(f"{path.name} has no title or searchable text")

    starts = []
    parts = []
    offset = 0
    for index, (anchor, text) in enumerate(page.paragraphs, 1):
        if anchor != f"p-{index}" or not text:
            raise ValueError(f"{path.name} needs a nonempty paragraph with id p-{index}")
        starts.append(offset)
        parts.append(text)
        # JavaScript string offsets are measured in UTF-16 code units.
        offset += len(text.encode("utf-16-le")) // 2 + 1

    return {
        "n": number,
        "title": page.title,
        "text": " ".join(parts),
        "paragraphStarts": starts,
    }


def main():
    root = Path(__file__).resolve().parent
    entries = [
        search_entry(root / "epistles" / f"{number:03}.html", number)
        for number in range(1, 112)
    ]
    payload = json.dumps(entries, ensure_ascii=False, separators=(",", ":"))
    (root / "search_data.js").write_text(
        "window.EPISTLES = " + payload + ";\n", encoding="utf-8", newline="\n"
    )


if __name__ == "__main__":
    main()
