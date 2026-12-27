[![make.fun · u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/zalana28/last-line-deduper-1948-entry/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/zalana28/last-line-deduper-1948-entry/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)

# Last-Line Deduper: fastest Node 22 dedup

An entry for the make.fun bounty "Last-Line Deduper: fastest Node 22 dedup":
given one UTF-8 text file of lines, write each distinct line exactly once —
the copy at its **last** occurrence — in the order of those last
occurrences, byte-exact, ending with a single trailing newline. Least CPU
time wins.

## Method

One backward pass over the raw bytes, no decoding and no per-line strings:

- Scanning a line from its end finds its start and folds every byte into a
  32-bit FNV-1a hash at the same time, so the input bytes are touched once.
- A flat open-addressing table in parallel `Int32Array`/`Uint32Array`s
  remembers lines already seen from the right; the first sighting in that
  direction is a line's last occurrence. The table grows (rehash) past 60%
  load.
- Every hash hit is verified byte for byte, so a collision — including the
  crafted same-length, same-ends, same-32-bit-hash lines the brief warns
  about — can only cost time, never correctness.
- Kept line ranges collect in typed arrays and are copied into a single
  output buffer in forward order. A one-line file short-circuits: it is
  already deduplicated.

Lines are compared as raw bytes, so a BOM, trailing blanks, case, composed
vs decomposed accents, and U+2028/U+2029 inside a line all behave exactly as
the brief requires (only LF ends a line).

## Run it

Requires Node.js 22+. It reads the one file in `/input` and writes
`/output/<id>.out`:

```sh
node main.ts
```

For local verification, point it at explicit paths:

```sh
INPUT_PATH=/tmp/case.in OUTPUT_PATH=/tmp/case.out node main.ts
```
