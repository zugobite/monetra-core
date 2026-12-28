#!/usr/bin/env node

// Checks the built package the way a consumer loads it. The unit tests import
// from src/, so they cannot see a broken bundle. Run `pnpm run build` first.
// Plain Node.js on purpose: it has to run on every version in "engines".

import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

const formats = {
  esm: {
    main: await import("monetra-core"),
    tokens: await import("monetra-core/tokens"),
  },
  cjs: {
    main: require("monetra-core"),
    tokens: require("monetra-core/tokens"),
  },
};

for (const [format, { main, tokens }] of Object.entries(formats)) {
  const { Converter, Money, money, parseLocaleString } = main;

  // Refunds split without losing a cent
  const parts = money("-1.00", "USD").split(3);
  assert.equal(parts.reduce((a, b) => a.add(b)).toDecimalString(), "-1.00");

  assert.equal(money("1234.56", "USD").format(), "$1,234.56");
  assert.equal(parseLocaleString("\u22120,05", { locale: "sv-SE" }), "-0.05");
  assert.equal(
    new Converter("USD", { EUR: 0.92 })
      .convert(money("100", "USD"), "EUR")
      .toDecimalString(),
    "92.00",
  );
  const amount = money("5.00", "USD");
  const revived = JSON.parse(JSON.stringify(amount), Money.reviver);
  assert.ok(revived instanceof Money);
  assert.ok(revived.equals(amount));

  // Both entry points share one currency registry
  assert.equal(tokens.ETH, main.ETH);
  tokens.defineToken({ code: "PTS", symbol: "P", decimals: 0 });
  assert.equal(money("500", "PTS").minor, 500n);

  // Error names survive bundling
  assert.throws(() => money("1", "USD").add(money("1", "EUR")), {
    name: "CurrencyMismatchError",
  });

  console.log(`${format}: ok`);
}

console.log(`Package works on Node.js ${process.version}`);
