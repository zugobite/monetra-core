import { describe, expect, it } from "vitest";
import * as core from "../../src";
import {
  Converter,
  defineToken,
  getCurrency,
  Money,
  money,
  registerCurrency,
  USD,
} from "../../src";

// TypeScript's `readonly` does not exist at runtime. These tests act as plain
// JavaScript, or as code that casts the types away.

const usd = (amount: string) => money(amount, "USD");

describe("Money", () => {
  it("cannot be changed", () => {
    const amount = usd("10.00") as any;
    expect(() => (amount.minor = 999n)).toThrow(TypeError);
    expect(() => (amount.currency = core.JPY)).toThrow(TypeError);
    expect(() => (amount.note = "x")).toThrow(TypeError);
    expect(() => delete amount.minor).toThrow(TypeError);
    expect(() => (amount.currency.decimals = 0)).toThrow(TypeError);
    expect(amount.format()).toBe("$10.00");
  });

  it("is frozen whichever way it was made", () => {
    const amount = usd("10.00");
    const made: Money[] = [
      Money.fromMinor(1, "USD"),
      Money.fromCents(1n, "USD"),
      Money.fromFloat(1.5, "USD", { suppressWarning: true }),
      Money.zero("USD"),
      amount.add(1),
      amount.subtract(1),
      amount.multiply(2),
      amount.divide(2),
      amount.negate(),
      amount.abs(),
      amount.percentage(10),
      ...amount.split(3),
      JSON.parse(JSON.stringify(amount), Money.reviver),
      new Converter("USD", { EUR: 0.9 }).convert(amount, "EUR"),
    ];
    for (const value of made) {
      expect(Object.isFrozen(value)).toBe(true);
      expect(Object.isFrozen(value.currency)).toBe(true);
    }
  });

  it("does not follow later edits of a custom currency object", () => {
    const points = { code: "PTS", symbol: "P", decimals: 2 };
    const amount = Money.fromMinor(100, points);
    points.decimals = 0;
    expect(amount.toDecimalString()).toBe("1.00");
  });
});

describe("currencies", () => {
  it("are frozen when built in", () => {
    const builtIn = Object.values(core).filter(
      (value): value is core.Currency =>
        typeof value === "object" && value !== null && "decimals" in value,
    );
    expect(builtIn.length).toBeGreaterThan(50);
    expect(builtIn.filter((currency) => !Object.isFrozen(currency))).toEqual(
      [],
    );
  });

  it("cannot have their ISO decimals redefined", () => {
    expect(() => registerCurrency({ ...USD, decimals: 0 })).toThrow(/ISO 4217/);
    expect(() =>
      defineToken({ code: "jpy", symbol: "¥", decimals: 2 }),
    ).toThrow(/ISO 4217/);
    expect(usd("1.00").minor).toBe(100n);
    expect(money("1", "JPY").minor).toBe(1n);
  });

  it("can still be given another symbol, or be defined as a token", () => {
    const original = getCurrency("USD");
    registerCurrency({ ...USD, symbol: "US$" });
    expect(getCurrency("USD").symbol).toBe("US$");
    registerCurrency(original);

    const token = defineToken({ code: "SECT", symbol: "S", decimals: 6 });
    expect(() => ((token as any).decimals = 0)).toThrow(TypeError);
    defineToken({ code: "SECT", symbol: "S", decimals: 18 });
    expect(getCurrency("SECT").decimals).toBe(18);
  });

  it("cannot be swapped through the map of all currencies", () => {
    core.getAllCurrencies().USD = { ...USD, decimals: 0 };
    expect(getCurrency("USD")).toBe(USD);
  });
});
