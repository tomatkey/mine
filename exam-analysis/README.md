# Exam coverage analysis

A workflow for using Claude Code to turn past papers and a question bank into a
revision plan for September.

## What this does and does not claim

It does **not** predict September. Topic frequency in March and June is treated
as evidence of *exposure* — what you have seen worked, what you have practised —
not as a forecast. Under the assumption that prior testing carries no signal
about the next paper, frequency counts have no predictive value, but coverage
gaps still do: a subtopic you have never met in a paper or a bank question is a
genuine risk regardless of what the examiners do next.

So the output is a ranked list of blind spots, not a list of tips.

## Files

| file | purpose |
|---|---|
| `syllabus.csv` | every topic/subtopic on the specification — the denominator |
| `questions.csv` | one row per question part, from papers and from the bank |
| `papers/` | drop the source PDFs here |
| `analyse.py` | reads both CSVs, prints coverage, gaps and a priority queue |

## Step 1 — get the material in

Put the March paper, the June paper, the mark schemes and any question-bank
export into `papers/`. PDFs, screenshots and plain text all work. Then in Claude
Code:

> Read every PDF in exam-analysis/papers/ and append one row to
> exam-analysis/questions.csv for each question part. Use the topic names in
> syllabus.csv exactly — if a question does not fit an existing topic, tell me
> rather than inventing one.

Claude Code reads PDFs directly. Do this one paper at a time and spot-check the
first few rows; extraction is the step where errors get baked in, and every
number downstream inherits them.

## Step 2 — build the syllabus list

Fill `syllabus.csv` from the official specification, not from the papers. This
is the part that makes gap analysis possible: if the denominator only contains
topics that have already been tested, a topic that has never appeared can never
show up as a gap. Ask Claude Code to cross-check:

> Compare syllabus.csv against the topics in questions.csv and list any spec
> point with no question against it.

## Step 3 — run it

```bash
python3 exam-analysis/analyse.py
python3 exam-analysis/analyse.py --by-command-word
```

The command-word breakdown is worth a look independently of topic. "Explain"
and "Calculate" fail in different ways, and a topic you can compute but not
justify will show up as covered in the topic table.

## Step 4 — work the queue

Section 1 of the priority queue is untouched spec content. Section 2 is bank
questions sitting unattempted. Work section 1 first; it is the only category
where you have no idea whether you can do it.

As you attempt bank questions, change `status` from `not_attempted` to
`attempted` and re-run. Add a `notes` entry when you got one wrong — the topic
table will say "covered" whether you scored full marks or nothing, so the notes
column is where that distinction lives.

## Column reference for `questions.csv`

- `source` — `paper` for a real past paper, `bank` for a practice item
- `year`, `session`, `paper` — e.g. `2026`, `June`, `2`; blank for bank items
- `question_no`, `part` — e.g. `3`, `a`
- `topic`, `subtopic` — must match `syllabus.csv` spelling exactly
- `command_word` — Explain, Calculate, Evaluate, Describe, …
- `marks` — integer
- `status` — `attempted` or `not_attempted`
- `notes` — free text; use it for what went wrong

## A caveat on the analysis itself

Two past papers is a very small sample. Even setting aside the independence
question, any percentage computed from ~60 question parts has error bars wide
enough to swallow most of the differences you will see between topics. Read the
per-topic counts as "seen / not seen", not as a ranking.
