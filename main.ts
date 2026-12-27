// Last-Line Deduper: keep each distinct line once, at its last occurrence,
// in the order of those last occurrences. Byte-exact, Node 22, no deps.
//
// Method: one backward pass over the raw bytes. Scanning a line from its
// end finds its start and folds every byte into a 32-bit FNV-1a hash at the
// same time, so the input is touched once. A flat open-addressing table
// (parallel Int32/Uint32 arrays, no per-line objects or strings) remembers
// the lines already seen from the right — the first sighting of a line in
// this direction is its last occurrence in the file. Hash hits are always
// verified byte for byte, so a hash collision can only cost time, never
// correctness. Kept line ranges are collected in typed arrays and copied
// into one output buffer in forward order.

const fs = require("fs");

function dedupe(buf) {
  const n = buf.length;
  if (n === 0) return buf;
  // A single line (only the final LF) is already deduplicated.
  if (buf.indexOf(10) === n - 1) return buf;

  let cap = 1024;
  while (cap < n / 12 && cap < 1 << 21) cap <<= 1;
  let mask = cap - 1;
  let starts = new Int32Array(cap); // start + 1; 0 means empty slot
  let lens = new Int32Array(cap);
  let hashes = new Uint32Array(cap);
  let count = 0;

  let keptS = new Int32Array(4096);
  let keptL = new Int32Array(4096);
  let keptN = 0;

  let end = n - 1; // current line is buf[start..end); buf[n-1] is the final LF
  while (end > 0) {
    let h = 2166136261;
    let i = end - 1;
    while (i >= 0 && buf[i] !== 10) {
      h = Math.imul(h ^ buf[i], 16777619);
      i--;
    }
    const start = i + 1;
    const len = end - start;
    h = (h ^ len) >>> 0;

    if (count * 10 > cap * 6) {
      const oldS = starts, oldL = lens, oldH = hashes;
      cap <<= 1;
      mask = cap - 1;
      starts = new Int32Array(cap);
      lens = new Int32Array(cap);
      hashes = new Uint32Array(cap);
      for (let j = 0; j < oldS.length; j++) {
        if (oldS[j] > 0) {
          let idx = oldH[j] & mask;
          while (starts[idx] > 0) idx = (idx + 1) & mask;
          starts[idx] = oldS[j];
          lens[idx] = oldL[j];
          hashes[idx] = oldH[j];
        }
      }
    }

    let idx = h & mask;
    let found = false;
    while (starts[idx] > 0) {
      if (hashes[idx] === h && lens[idx] === len) {
        const s = starts[idx] - 1;
        let eq = true;
        for (let k = 0; k < len; k++) {
          if (buf[s + k] !== buf[start + k]) { eq = false; break; }
        }
        if (eq) { found = true; break; }
      }
      idx = (idx + 1) & mask;
    }

    if (!found) {
      starts[idx] = start + 1;
      lens[idx] = len;
      hashes[idx] = h;
      count++;
      if (keptN === keptS.length) {
        const a = new Int32Array(keptN * 2);
        const b = new Int32Array(keptN * 2);
        a.set(keptS);
        b.set(keptL);
        keptS = a;
        keptL = b;
      }
      keptS[keptN] = start;
      keptL[keptN] = len;
      keptN++;
    }
    end = i; // LF before this line, or -1 at the top of the file
  }

  let total = 0;
  for (let j = 0; j < keptN; j++) total += keptL[j] + 1;
  const out = Buffer.allocUnsafe(total);
  let pos = 0;
  for (let j = keptN - 1; j >= 0; j--) {
    buf.copy(out, pos, keptS[j], keptS[j] + keptL[j]);
    pos += keptL[j];
    out[pos++] = 10;
  }
  return out;
}

const inputPath = process.env.INPUT_PATH;
let inFile, outFile;
if (inputPath) {
  inFile = inputPath;
  outFile = process.env.OUTPUT_PATH || "/output/entry.out";
} else {
  const file = fs.readdirSync("/input")[0];
  inFile = "/input/" + file;
  outFile = "/output/" + file.slice(0, -2) + "out";
}
fs.writeFileSync(outFile, dedupe(fs.readFileSync(inFile)));
