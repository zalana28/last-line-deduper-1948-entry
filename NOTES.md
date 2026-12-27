# Notes — last-line-deduper-1948-entry

Bounty: u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133
"Last-Line Deduper: fastest Node 22 dedup", $2 pot, winner only,
deadline 2026-12-30T09:00:00Z (30 Dec 16:00 WIB), no entry fee.
Published 2026-12-27T12:45:30Z; built in the 19:48 WIB board-watch run.

## Design choices, from local benchmarks

Candidates measured on synthetic cases shaped like the brief's tests
(910k short lines / 50k distinct, 100k long lines / 20k distinct,
500k unique short lines, one 5 MB line, 910k copies of one line):

- String split + backward `Set`: correct but allocates a string per line.
- Forward `Map` delete/set: slowest everywhere.
- Backward byte scan + FNV-1a + flat open-addressing table (chosen):
  fastest on every multi-line case (roughly 1.5–3.5x the Set version),
  because lines are never decoded or allocated and the hash is folded
  into the boundary scan.
- 4-byte-chunk hashing (`readUInt32LE`) was slower: it needs a separate
  boundary scan, so bytes are touched twice.
- A final hash-mix step and larger initial tables both measured slower
  on these shapes; initial capacity is file-size/12 rounded up to a
  power of two, growing at 60% load.
- Kept ranges in typed arrays beat JS arrays of numbers.
- One-line input returns as-is (native `indexOf` finds the only LF),
  avoiding a JS hash loop over a multi-MB single line.

Correctness never depends on the hash: hits are byte-verified, per the
brief's warning about crafted hash collisions and same-ends lines.

## Verification

- Brief example order (cherry, banana, date, apple) reproduced.
- Fuzzed against a naive reference (split + backward Set) on random
  small-alphabet inputs including blanks-only lines, trailing spaces,
  BOM, composed/decomposed accents, and U+2028 inside lines:
  byte-identical output.
- Large synthetic cases byte-identical to the reference; reruns
  deterministic (no clock, no randomness, no network, no child process).
