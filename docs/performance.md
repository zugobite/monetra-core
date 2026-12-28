# Performance

`monetra-core` uses native `BigInt` arithmetic for maximum speed. All monetary values are stored as integer minor units, avoiding the overhead of decimal string parsing during computation.

---

## Core Operations

Measured on an Apple M4 Pro with Node.js 26. Expect other figures on your machine.

| Operation              | Throughput              | Notes                                    |
| ---------------------- | ----------------------- | ---------------------------------------- |
| Addition               | ~32 million ops/sec     | BigInt addition on minor units           |
| Subtraction            | ~30 million ops/sec     | BigInt subtraction on minor units        |
| Multiplication         | ~37 million ops/sec     | By a whole number                        |
| Multiplication         | ~10 million ops/sec     | By a decimal string, with rounding       |
| Division               | ~34 million ops/sec     | By a whole number, with rounding         |
| Equality check         | ~84 million ops/sec     | BigInt comparison                        |
| Object creation        | ~34 million ops/sec     | `Money.fromMinor()`                      |
| String parsing         | ~8 million ops/sec      | `money("19.99", "USD")`                  |
| Formatting             | ~18,000 ops/sec         | `format()`, which uses `Intl`            |

---

## Allocation

| Recipients | Throughput                    |
| ---------- | ----------------------------- |
| 3          | ~3.5 million splits/sec       |
| 10         | ~1.4 million splits/sec       |
| 1,000      | ~9,900 splits/sec             |
| 10,000     | ~910 splits/sec               |

---

## Why BigInt is Fast

1. **Native runtime primitive** — no library overhead, no object allocation for arithmetic
2. **Integer-only arithmetic** — no decimal point tracking or string manipulation during computation
3. **Single representation** — amounts are always in minor units; conversion happens only at display time

---

## Tips

- Prefer `Money.fromMinor()` over `money("…")` when you already have integer amounts (avoids string parsing)
- Use `allocate()` instead of repeated `divide()` calls for multi-way splits
- Import only what you need — the package is fully tree-shakeable
