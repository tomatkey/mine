#!/usr/bin/env python3
"""Coverage and gap analysis over past papers plus question-bank practice.

Deliberately NOT a predictor. Past appearance is treated as evidence of what you
have been exposed to, never as evidence of what comes next. The questions it
answers are: which parts of the spec have I seen worked examples of, which have I
actually practised, and which have I never touched in either place.

    python3 exam-analysis/analyse.py
    python3 exam-analysis/analyse.py --by-command-word
"""

import argparse
import csv
import sys
from collections import Counter, defaultdict
from pathlib import Path

HERE = Path(__file__).parent


def load(path):
    """Read a CSV, skipping blank lines and #-prefixed comment rows."""
    if not path.exists():
        sys.exit(f"missing {path.name} - create it before running")
    with path.open(newline="", encoding="utf-8") as fh:
        rows = [
            r
            for r in csv.DictReader(fh)
            if any((v or "").strip() for v in r.values())
            and not (r.get(next(iter(r))) or "").lstrip().startswith("#")
        ]
    return rows


def key(row):
    return ((row.get("topic") or "").strip(), (row.get("subtopic") or "").strip())


def to_int(value):
    try:
        return int(float(value))
    except (TypeError, ValueError):
        return 0


def bar(n, scale=1):
    return "#" * min(int(n * scale), 40)


def report(questions, syllabus, by_command_word):
    papers = [q for q in questions if (q.get("source") or "").strip() == "paper"]
    bank = [q for q in questions if (q.get("source") or "").strip() == "bank"]

    seen_in_papers = {key(q) for q in papers}
    seen_in_bank = {key(q) for q in bank}
    practised = {key(q) for q in bank if (q.get("status") or "").strip() == "attempted"}

    spec = [key(s) for s in syllabus] or sorted(seen_in_papers | seen_in_bank)

    marks_by_topic = defaultdict(int)
    for q in papers:
        marks_by_topic[key(q)] += to_int(q.get("marks"))

    sessions = sorted({(q.get("year"), q.get("session")) for q in papers})
    session_labels = [f"{y or '?'} {s or '?'}".strip() for y, s in sessions]

    print("=" * 72)
    print("COVERAGE AND GAP ANALYSIS")
    print("=" * 72)
    print(f"past-paper questions logged : {len(papers)}")
    print(f"question-bank items logged  : {len(bank)}")
    print(f"sessions covered            : {', '.join(session_labels) or 'none'}")
    print(f"spec lines tracked          : {len(spec)}")
    print()

    print("-" * 72)
    print("PER-TOPIC EXPOSURE")
    print("-" * 72)
    print(f"{'topic / subtopic':<40} {'papers':>7} {'bank':>6} {'done':>6}  status")
    for k in spec:
        in_papers = sum(1 for q in papers if key(q) == k)
        in_bank = sum(1 for q in bank if key(q) == k)
        done = sum(
            1
            for q in bank
            if key(q) == k and (q.get("status") or "").strip() == "attempted"
        )
        if not in_papers and not in_bank:
            status = "NEVER SEEN - blind spot"
        elif in_bank and not done:
            status = "bank items unattempted"
        elif in_papers and not in_bank:
            status = "no practice available"
        else:
            status = "covered"
        label = " / ".join(p for p in k if p)
        print(f"{label[:40]:<40} {in_papers:>7} {in_bank:>6} {done:>6}  {status}")
    print()

    blind = [k for k in spec if k not in seen_in_papers and k not in seen_in_bank]
    unpractised = [k for k in spec if k in seen_in_bank and k not in practised]

    print("-" * 72)
    print("PRIORITY QUEUE")
    print("-" * 72)
    print("These are ranked by revision risk, not by likelihood of appearing.")
    print()
    print(f"1. Never seen in any source ({len(blind)}):")
    for k in blind:
        print(f"     {' / '.join(p for p in k if p)}")
    if not blind:
        print("     (none)")
    print()
    print(f"2. Bank items exist but not attempted ({len(unpractised)}):")
    for k in unpractised:
        print(f"     {' / '.join(p for p in k if p)}")
    if not unpractised:
        print("     (none)")
    print()

    if marks_by_topic:
        print("-" * 72)
        print("MARKS SEEN PER TOPIC (past papers only)")
        print("-" * 72)
        print("Shows where the marks sat in papers you have. It describes those")
        print("papers; it does not forecast September.")
        print()
        for k, m in sorted(marks_by_topic.items(), key=lambda kv: -kv[1]):
            label = " / ".join(p for p in k if p)
            print(f"{label[:34]:<34} {m:>4}  {bar(m)}")
        print()

    if by_command_word:
        print("-" * 72)
        print("COMMAND WORDS")
        print("-" * 72)
        print("Which skills the questions demand, independent of topic.")
        print()
        for src, rows in (("papers", papers), ("bank", bank)):
            counts = Counter(
                (r.get("command_word") or "").strip() for r in rows if r.get("command_word")
            )
            print(f"  {src}:")
            for word, n in counts.most_common():
                print(f"    {word[:24]:<24} {n:>3}  {bar(n, 2)}")
            if not counts:
                print("    (none logged)")
            print()


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--by-command-word", action="store_true",
                    help="also break down by command word (Explain, Calculate, ...)")
    ap.add_argument("--questions", default=HERE / "questions.csv", type=Path)
    ap.add_argument("--syllabus", default=HERE / "syllabus.csv", type=Path)
    args = ap.parse_args()

    report(load(args.questions), load(args.syllabus), args.by_command_word)


if __name__ == "__main__":
    main()
