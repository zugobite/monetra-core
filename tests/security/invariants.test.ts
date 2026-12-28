import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  Converter,
  CurrencyMismatchError,
  Money,
  money,
  RoundingMode,
  RoundingRequiredError,
} from "../../src";

// One block for each item under "Critical Financial Invariants" in SECURITY.md.

const minor = fc.bigInt({ min: -(10n ** 30n), max: 10n ** 30n });
const usd = (value: bigint) => Money.fromMinor(value, "USD");
const modes = Object.values(RoundingMode);

describe("silent rounding", () => {
  const factor = fc
    .tuple(fc.integer({ min: 1, max: 10 ** 9 }), fc.integer({ min: 0, max: 9 }))
    .map(([digits, scale]) => ({
      text: `${digits}e-${scale}`,
      decimal: (() => {
        const padded = String(digits).padStart(scale + 1, "0");
        const split = padded.length - scale;
        return scale === 0
          ? padded
          : `${padded.slice(0, split)}.${padded.slice(split)}`;
      })(),
      numerator: BigInt(digits),
      denominator: 10n ** BigInt(scale),
    }));

  it("never happens in multiply and divide without a rounding mode", async () => {
    await fc.assert(
      fc.property(minor, factor, (value, by) => {
        const exact = (top: bigint, bottom: bigint, run: () => Money) => {
          if (top % bottom === 0n) expect(run().minor).toBe(top / bottom);
          else expect(run).toThrow(RoundingRequiredError);
        };
        exact(value * by.numerator, by.denominator, () =>
          usd(value).multiply(by.decimal),
        );
        exact(value * by.denominator, by.numerator, () =>
          usd(value).divide(by.decimal),
        );
      }),
      { numRuns: 2000 },
    );
  });

  it("is off by less than one minor unit when a mode is given", async () => {
    await fc.assert(
      fc.property(
        minor,
        factor,
        fc.constantFrom(...modes),
        (value, by, rounding) => {
          const result = usd(value).multiply(by.decimal, { rounding }).minor;
          const error = result * by.denominator - value * by.numerator;
          expect(error < 0n ? -error : error).toBeLessThan(by.denominator);
        },
      ),
      { numRuns: 2000 },
    );
  });
});

describe("currency mismatch", () => {
  const a = money("1.00", "USD");
  const b = money("1.00", "EUR");

  it.each<[string, () => unknown]>([
    ["add", () => a.add(b)],
    ["subtract", () => a.subtract(b)],
    ["greaterThan", () => a.greaterThan(b)],
    ["greaterThanOrEqual", () => a.greaterThanOrEqual(b)],
    ["lessThan", () => a.lessThan(b)],
    ["lessThanOrEqual", () => a.lessThanOrEqual(b)],
    ["compare", () => a.compare(b)],
    ["clamp", () => a.clamp(b, b)],
    ["Money.min", () => Money.min(a, b)],
    ["Money.max", () => Money.max(a, b)],
  ])("throws CurrencyMismatchError in %s", (_name, run) => {
    expect(run).toThrow(CurrencyMismatchError);
  });

  it("is not equal", () => {
    expect(a.equals(b)).toBe(false);
  });
});

describe("overflow", () => {
  it("does not exist: results match plain BigInt at any size", async () => {
    const huge = fc.bigInt({ min: -(2n ** 512n), max: 2n ** 512n });
    await fc.assert(
      fc.property(
        huge,
        huge,
        fc.integer({ min: -(10 ** 9), max: 10 ** 9 }),
        (x, y, n) => {
          expect(usd(x).add(usd(y)).minor).toBe(x + y);
          expect(usd(x).subtract(usd(y)).minor).toBe(x - y);
          expect(usd(x).multiply(n).minor).toBe(x * BigInt(n));
          expect(usd(x).negate().minor).toBe(-x);
          expect(usd(x).compare(usd(y))).toBe(x < y ? -1 : x > y ? 1 : 0);
        },
      ),
    );
  });

  it("does not disturb conversion between 0 and 18 decimals", () => {
    const converter = new Converter("USD", { JPY: 100, ETH: 0.0005 });
    const amount = usd(10n ** 40n);
    expect(converter.convert(amount, "JPY").minor).toBe(10n ** 40n);
    expect(converter.convert(amount, "ETH").minor).toBe(5n * 10n ** 52n);
  });
});

describe("allocation discrepancy", () => {
  it("does not exist for any amount, sign or weights", async () => {
    await fc.assert(
      fc.property(
        minor,
        // Up to three decimals. Scientific notation is refused on purpose
        fc.array(
          fc.integer({ min: 0, max: 10 ** 9 }).map((ratio) => ratio / 1000),
          { minLength: 1, maxLength: 20 },
        ),
        (value, ratios) => {
          fc.pre(ratios.some((ratio) => ratio > 0));
          const parts = usd(value).allocate(ratios);
          expect(parts).toHaveLength(ratios.length);
          expect(parts.reduce((sum, part) => sum + part.minor, 0n)).toBe(value);
          parts.forEach((part, i) => {
            if (ratios[i] === 0) expect(part.isZero()).toBe(true);
            // Nobody owes money when a payment is divided, or the reverse
            expect(value >= 0n ? part.minor >= 0n : part.minor <= 0n).toBe(
              true,
            );
          });
        },
      ),
      { numRuns: 1000 },
    );
  });

  it("does not exist when splitting, and parts differ by one unit at most", async () => {
    await fc.assert(
      fc.property(minor, fc.integer({ min: 1, max: 200 }), (value, ways) => {
        const parts = usd(value)
          .split(ways)
          .map((part) => part.minor);
        expect(parts.reduce((sum, part) => sum + part, 0n)).toBe(value);
        const sorted = [...parts].sort((x, y) => (x < y ? -1 : x > y ? 1 : 0));
        expect(sorted[ways - 1] - sorted[0]).toBeLessThanOrEqual(1n);
      }),
    );
  });
});
