# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.3.0] - 2027-01-02

This version corrects wrong amounts, and has breaking changes: some input that gave a wrong result now throws, and some results differ. Read the [upgrade guide](docs/guides/upgrading-to-0.3.md) first. The money code is the same as in [Monetra 4.0.0](https://github.com/zugobite/monetra/blob/main/CHANGELOG.md).

### Added

- An [upgrade guide](docs/guides/upgrading-to-0.3.md) from 0.2.0.

### Changed

- Amounts use the separators for money instead of those for plain numbers: `1'234.50 CHF` in fr-CH and `€ 1.234.567,50` in de-AT. A few languages, such as Marathi and Tamil, group digits differently too, as `Intl` does. `parseLocaleString` reads the new and the old form.
- Every error extends `MonetraError` and has a code, as the documentation said. Most messages are the same. Errors that were a plain `Error` have another `name` now, mostly `InvalidArgumentError`.

### Fixed

- `parseLocaleString` and `parseLocaleToMinor` returned a wrong amount for text that they now refuse:
  - `"5k"`, `"$1.5M"`, `"1.5 million"` and `"50%"` lost the text that changes the amount. Only currency symbols, codes and names in the language of the locale are accepted around it now, so text such as `"Total: 5.00"` throws too.
  - `",50"` in en-US and `".50"` in de-DE were read as 50.
  - `"5.-"` and `"100/-"` were read as negative.
- `parseLocaleString("$100.00 (USD)")` was negative because of the brackets. So were names with a hyphen, such as the German `"5 US-Dollar"`. Both are positive now, and `"USD.50"` is 0.50 instead of 50.
- `parseLocaleString` throws for text without digits, instead of returning an empty string.
- `Money.fromFloat` changed amounts of 16 digits or more: `12345678901234.56` became `12345678901234.60`. For currencies with 18 decimals, this also keeps the residue of a calculation: `0.1 + 0.2` ETH is `0.30000000000000004`.
- A token defined with lowercase letters, such as `wETH`, is found by that code. Its stored code stays in capitals.
- `registerCurrency`, and every function that takes a currency object, refuse decimals that are not a whole number of zero or more.
- `Converter.convert` and `MoneyBag.get` throw `InvalidPrecisionError` when the code matches but the decimals differ. They returned an amount with the wrong decimals.
- `Money.split` refuses anything but a whole number of 1 or more. `split("3")` returned one part.

## [0.2.0] - 2026-12-28

This version takes over the money code of [Monetra 3.0.0](https://github.com/zugobite/monetra/releases/tag/v3.0.0). Version 0.1.0 was a copy of 2.3.0 and has the calculation errors listed under Fixed.

### Added

- **`crossRate`** and **`arbitrageWarning`** - Derive an exchange rate from two others, and compare it with a direct quote.
- **`convertWithFees`** - Convert with a spread and fees, and return `grossAmount`, `fees`, `netAmount` and `effectiveRate`.
- `tests/security`, which tries to break each item under "Critical Financial Invariants" in the security policy.
- Every active ISO 4217 currency that has a minor unit: 109 more, including CLF with four decimals, XOF, XAF, TND and RSD. The documentation already claimed this, but only 58 were built in.
- An [AI policy](AI_POLICY.md).

### Changed

These calls used to return a wrong or misleading result, and now throw:

- Multiplying or dividing by a string that is not a plain decimal, such as `""` (was `0`) or `"0x10"` (was `16`).
- `Money.fromMinor` and `Money.reviver` with anything but a whole number, such as `""`, `"0x10"` or `true`, and `Money.fromMinor` with a number beyond `Number.MAX_SAFE_INTEGER`. Pass a `BigInt` there.
- `Money.reviver` when the stored `precision` differs from the decimals of the registered currency.
- Combining amounts with the same currency code but different decimals.
- `Converter.convert` with an exchange rate that is zero, negative or not finite.
- `parseLocaleString` with more than one amount, such as `"$5 or $9"`, with scientific notation, or with digit groups that do not fit the locale, such as `"12,34"` for en-US (was `1234`).
- `registerCurrency` and `defineToken` for an ISO 4217 code with other decimals than the standard, and `defineToken` with decimals that are not a whole number of zero or more.

Other changes:

- The new currencies have fixed decimals like the others, so `registerCurrency` and `defineToken` refuse these codes with other decimals. If you registered one of them yourself, or named a token after one (such as `TOP`), check the decimals.
- `Money` objects and registered currencies are frozen. They were only read-only in TypeScript.
- `Money.equals` returns `false` for amounts with the same currency code but different decimals.
- `Converter.convert` applies each rate as an exact fraction, with `HALF_EVEN`, instead of multiplying by a binary float.
- Several calls that already failed on invalid input throw `InvalidArgumentError` instead of `SyntaxError` or `RangeError`.
- The published code is no longer minified, so you can read what you install. `CHANGELOG.md` is no longer in the package.

### Fixed

- Allocating or splitting a negative amount lost minor units: -$1.00 split three ways summed to -$0.99.
- `percentage`, `addPercent` and `subtractPercent` could round an exact half the wrong way.
- `Money.fromFloat` ignored its `rounding` option. It also rounds the decimal value now: `1.005` is $1.01 (was $1.00).
- `parseLocaleString` dropped the sign for the Unicode minus (used in Swedish, for example) and for a trailing minus, and read `"1e5"` as `15`.
- `money(".-5", "USD")` was accepted and gave -$0.05.
- Locales with their own digits, such as Arabic and Bengali, no longer mix two digit scripts in one amount.
- Tokens defined through `"monetra-core/tokens"` were unknown to `"monetra-core"`.
- Errors lost their class name in the published build. `error.name` was `"I"` instead of `"CurrencyMismatchError"`.
- Documentation: examples used `new Converter("USD")` and `setRate()`, which do not exist, about 30 stated results were wrong, and a sample for cleaning up user input turned `€ 999,99` into €99,999.

## [0.1.0] - 2026-02-07

### Added

This is the initial release of `monetra-core`, extracted from the full [Monetra](https://github.com/zugobite/monetra) framework (v2.3.0). It contains only the correctness-focused foundation layer.

#### Core Money (`Money` class)

- Immutable, BigInt-based monetary value object
- `Money.fromMinor()`, `Money.fromMajor()`, `Money.fromCents()`, `Money.fromDecimal()`, `Money.fromFloat()`
- Arithmetic: `add`, `subtract`, `multiply`, `divide`, `abs`, `negate`, `clamp`
- Comparisons: `equals`, `greaterThan`, `lessThan`, `greaterThanOrEqual`, `lessThanOrEqual`, `compare`
- Financial helpers: `percentage`, `addPercent`, `subtractPercent`, `split`
- Static helpers: `Money.min()`, `Money.max()`, `Money.zero()`
- Serialization: `toJSON()`, `Money.reviver`, `toDecimalString()`
- `money()` convenience factory function

#### Currency & Registry

- ISO 4217 currency support with 60+ currencies
- Automatic decimal precision handling (0–18 decimal places)
- `Currency` metadata objects with code, name, symbol, and decimals
- Global currency registry with `getCurrency()` lookups

#### Custom Tokens

- `defineToken()` factory for custom currencies and crypto tokens
- High-precision support up to 18 decimals (ETH, BTC, USDC, USDT presets)
- Custom symbol support in formatting
- Token metadata: `chainId`, `contractAddress`, `standard`, `coingeckoId`

#### Rounding

- Six explicit rounding modes: `HALF_UP`, `HALF_DOWN`, `HALF_EVEN`, `FLOOR`, `CEIL`, `TRUNCATE`
- Required on lossy operations — no silent precision loss

#### Allocation

- Deterministic splitting across any number of ratios
- Lossless remainder distribution (total always equals original)
- GAAP-compliant splitting algorithms

#### Formatting & Parsing

- Locale-aware formatting via `Intl.NumberFormat`
- Accounting format support (parenthesised negatives)
- `parseLocaleString()` and `parseLocaleToMinor()` for parsing

#### Multi-Currency

- `Converter` class with exchange rate management
- Historical rate support via `addHistoricalRate()`
- `MoneyBag` for aggregating values across multiple currencies
- Type-safe currency mismatch prevention

#### Error Handling

- `CurrencyMismatchError` with actionable tips
- `InvalidArgumentError`, `OverflowError`, `RoundingRequiredError`
- `InsufficientFundsError`, `InvalidPrecisionError`
- Error codes on all error classes (`MonetraErrorCode` enum)

### Removed (vs. Monetra v2.3.0)

The following modules from the full Monetra framework are **not included** in `monetra-core`:

- **Financial Mathematics** — `pmt`, `npv`, `irr`, `futureValue`, `presentValue`, loan amortisation, compound/simple interest, depreciation, leverage ratios, ROI, `Rate` class
- **Ledger System** — `Ledger`, `DoubleEntryLedger`, `Account`, `JournalEntry`, chart-of-accounts templates, SHA-256 hash chain verification
- **Benchmarks** — micro and stress benchmark suites
- **Mutation Testing** — Stryker configuration and reports

These features remain available in the full [`monetra`](https://github.com/zugobite/monetra) package.
