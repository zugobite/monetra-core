# Upgrading to 0.3

What to check when you move from 0.2.0 to 0.3.0. No function, class or method was removed, and Node.js 18 is still the oldest supported version. Most changes affect input that used to be accepted and gave a wrong amount. It now throws.

---

## Before you upgrade

A range such as `^0.2.0` does not install this version. Ask for it:

```bash
npm install monetra-core@0.3
```

Then run your own tests, and look through the changes on this page.

---

## Most likely to affect you

### Amounts that people type

`parseLocaleString` and `parseLocaleToMinor` refuse text that they used to skip, because it can change the amount. `"5k"` was read as 5. Only a sign, brackets around the whole amount, and the symbol, code or name of a currency are accepted next to the number.

Empty text throws too. It used to return an empty string, so check for it first if the field is optional:

```typescript
import { parseLocaleString } from "monetra-core";

/** The amount as decimal text, or the reason to ask again. */
export function readAmount(text: string, locale: string) {
  if (text.trim() === "") return { error: "Enter an amount" };
  try {
    return { amount: parseLocaleString(text, { locale }) };
  } catch {
    return { error: "Enter one amount, such as 1234.50" };
  }
}
```

Names are read in the language of the locale: `"5 dollars"` for en-US, but not for de-DE.

### Code that checks for errors

Every error now extends `MonetraError` and has a `code`. Most messages are the same. Check code that:

- **compares `error.name` with `"Error"`**, or expects a `RangeError` or `SyntaxError`. Most of these are an `InvalidArgumentError` now.

The [error handling guide](./error-handling.md) lists every code.

### Formatted text in some languages

`format()` uses the separators for money, as `Intl` does, instead of those for plain numbers:

| Locale | 0.2.0 | 0.3 |
| --- | --- | --- |
| fr-CH | `1'234'567,50 CHF` | `1'234'567.50 CHF` |
| de-AT | `€ 1 234 567,50` | `€ 1.234.567,50` |
| ta-IN | `₹ 12,34,567.50` | `₹ 1,234,567.50` |

Marathi and Malayalam change like Tamil. The exact text depends on your Node.js or browser version. English, German for Germany, French for France and most other languages are the same. Check snapshot tests and code that compares formatted text. `parseLocaleString` reads both forms.

---

## Calls that now throw

| Call | Input | Do this instead |
| --- | --- | --- |
| `parseLocaleString`, `parseLocaleToMinor` | `"5k"`, `"$1.5M"`, `"1.5 million"`, `"50%"`, `"Total: 5.00"` | Ask the user to correct the amount |
| | `",50"` for en-US, `".50"` for de-DE and fr-FR | Use the locale the amount was written in |
| | `"5.-"`, `"100/-"`, `"100 (incl. VAT)"` | Pass only the amount |
| | `""`, `"abc"` | Check for empty text first |
| `registerCurrency`, and calls with a currency object | Decimals that are not a whole number of zero or more, such as `"2"` | Use a number |
| `Converter.convert`, `MoneyBag.get` | A currency with the same code but other decimals | Use one definition per currency |
| `split` | `"3"`, or anything else but a whole number of 1 or more | Pass a number |

---

## Results that change

| Call | 0.2.0 | 0.3 |
| --- | --- | --- |
| `parseLocaleString("$100.00 (USD)", { locale: "en-US" })` | `"-100.00"` | `"100.00"` |
| `parseLocaleString("5 US-Dollar", { locale: "de-DE" })` | `"-5"` | `"5"` |
| `parseLocaleString("USD.50", { locale: "en-US" })` | `"50"` | `".50"` |
| `Money.fromFloat(12345678901234.56, "USD")` | 12345678901234.60 | 12345678901234.56 |
| `Money.fromFloat(0.1 + 0.2, "ETH")` | 0.3 | 0.30000000000000004 |
| A token defined as `wETH`, looked up as `"wETH"` | Throws | Found |

### Check amounts you already stored

The old version returned these wrong amounts without an error. If you stored amounts that were read from free text, look for input with text such as `k`, `M`, `million` or `%` next to the number, or with brackets or a hyphen in the text for the currency.

The [changelog](../../CHANGELOG.md) has the full list.
