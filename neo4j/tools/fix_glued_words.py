#!/usr/bin/env python3
"""Put back the spaces missing from the exported question bank.

The dump's text lost the space after letters of the Unicode block
"Latin Extended Additional" (U+1E00-U+1EFF): ữ, ể, ố, ộ, ị ... e.g.
"dữliệu", "mởnào", "ngữPython". Typical of text copied out of a PDF.

The script only splits right after such a letter, and only when every
piece is a valid Vietnamese syllable (or, after the first piece, a Latin
word or number). When several cuts work it takes the one with the fewest
pieces ("quảcủa" -> "quả của", not "quả củ a"), and only if that one is
the single best. A word that is already a valid syllable is never
touched. Anything it cannot split with certainty goes to the review list.

Usage:
  python3 neo4j/tools/fix_glued_words.py            # rewrite the seed + reports
  python3 neo4j/tools/fix_glued_words.py --check    # exit 1 if something is left to fix
"""
import argparse
import collections
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from vi_syllable import is_syllable  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
SEED = ROOT / "neo4j/seed/question-bank.cypher"
CHANGES = ROOT / "neo4j/tools/reports/glued-words-changes.tsv"
REVIEW = ROOT / "neo4j/tools/reports/glued-words-review.md"

STRING = re.compile(r'"((?:[^"\\]|\\.)*)"')
WORD = re.compile(r"[^\W_]+")  # letters and digits
EXT = lambda c: 0x1E00 <= ord(c) <= 0x1EFF  # noqa: E731


def is_piece(p: str, first: bool) -> bool:
    if is_syllable(p):
        return True
    # a Latin word after the Vietnamese one: Python, HTML, IPv4, 0, web ...
    return not first and p.isascii() and p[0].isalnum()


def cost(seg):
    """Fewest pieces wins; a lowercase Latin piece ("web") counts extra."""
    return len(seg) + sum(10 for p in seg if p.isascii() and p[0].islower() and not is_syllable(p))


def segmentations(word: str):
    """All ways to cut `word` right after U+1Exx letters into valid pieces."""
    cuts = [i + 1 for i, c in enumerate(word[:-1]) if EXT(c)]
    out = []

    def go(start, acc):
        if is_piece(word[start:], not acc):
            out.append(acc + [word[start:]])
        for c in cuts:
            if c > start and is_piece(word[start:c], not acc):
                go(c, acc + [word[start:c]])

    go(0, [])
    return [s for s in out if len(s) > 1]


def needs_look(word: str) -> bool:
    if word.isascii() or is_syllable(word):
        return False
    return any(EXT(c) for c in word[:-1])


def foreign(word: str) -> bool:
    """Letters from another script slipped into the text (e.g. Thai, Chinese)."""
    return any(c.isalpha() and not c.isascii() and not (0xC0 <= ord(c) <= 0x24F or EXT(c)) for c in word)


def fix_text(s: str, unsure: list):
    def repl(m):
        w = m.group()
        if foreign(w):
            unsure.append((w, None))
            return w
        if not needs_look(w):
            return w
        segs = sorted(segmentations(w), key=cost)
        if len(segs) == 1 or (segs and cost(segs[0]) < cost(segs[1])):
            return " ".join(segs[0])
        unsure.append((w, [" ".join(x) for x in segs]))
        return w

    return WORD.sub(repl, s)


def label_of(lines, idx):
    for line in lines[idx:]:
        m = re.search(r"MERGE \(n:(\w+)", line)
        if m:
            return m.group(1)
    return "?"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()

    lines = SEED.read_text(encoding="utf-8").split("\n")
    changes, review = [], []
    for i, line in enumerate(lines):
        if not line.lstrip().startswith("{"):
            continue  # only data rows

        def fix_literal(m):
            # property name right before the literal, e.g. noi_dung: "..."
            key = re.search(r"(\w+):\s*$", line[: m.start()])
            unsure = []
            new = fix_text(m.group(1), unsure)
            ctx = (i + 1, label_of(lines, i), key.group(1) if key else "?")
            if new != m.group(1):
                changes.append(ctx + (m.group(1), new))
            for w, options in unsure:
                review.append(ctx + (w, options, new))
            return '"' + new + '"'

        lines[i] = STRING.sub(fix_literal, line)

    if args.check:
        print(f"{len(changes)} strings still to fix, {len(review)} words to review")
        sys.exit(1 if changes else 0)

    SEED.write_text("\n".join(lines), encoding="utf-8")
    CHANGES.parent.mkdir(parents=True, exist_ok=True)
    with CHANGES.open("w", encoding="utf-8") as f:
        f.write("line\tlabel\tproperty\tbefore\tafter\n")
        for row in changes:
            f.write("\t".join(str(x).replace("\t", " ") for x in row) + "\n")

    by = collections.Counter((r[1], r[2]) for r in changes)
    with REVIEW.open("w", encoding="utf-8") as f:
        f.write("# Chữ dính liền: các chỗ cần duyệt tay\n\n")
        f.write("Script `neo4j/tools/fix_glued_words.py` không tự sửa các từ dưới đây vì không chắc cách tách. ")
        f.write("Sửa tay trong `neo4j/seed/question-bank.cypher` (số dòng ở cột đầu) nếu cần.\n\n")
        if not review:
            f.write("Không còn chỗ nào.\n")
        for line_no, label, key, w, options, s in review:
            if options is None:
                opt = "có chữ của bảng chữ cái khác (lỗi gốc của dữ liệu)"
            elif options:
                opt = " / ".join(f"`{o}`" for o in options)
            else:
                opt = "không tách được thành âm tiết hợp lệ"
            f.write(f"- dòng {line_no} ({label}.{key}): `{w}`: {opt}\n  > {s}\n")
    print(f"changed {len(changes)} strings; review {len(review)} words")
    for (label, key), n in sorted(by.items()):
        print(f"  {label}.{key}: {n}")


if __name__ == "__main__":
    main()
