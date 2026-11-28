# Taltec

A seven-page fintech web app built for a university assignment by adapting the
[Tooplate "Mini Finance" template](https://www.tooplate.com/view/2135-mini-finance)
using only an AI coding tool, with no manual code edits.

**Live site:** https://ahmaaz10.github.io/taltec/

## Pages

| File | Page |
|---|---|
| `index.html` | Overview: balance, 3D card, cash flow, rates, recent transactions |
| `wallet.html` | Wallet: balance chart, transactions, send money |
| `exchange.html` | Exchange: currency converter, route globe, price chart |
| `transaction-detail.html` | Details of one payment |
| `profile.html` | Account profile |
| `settings.html` | Profile, password and notification settings |
| `help-center.html` | Searchable questions and contact form |

## How it is built

Plain HTML, CSS and JavaScript with the template's Bootstrap and jQuery. No build
step: open `index.html` in a browser. Three.js, the Onest font and live exchange
rates load from the internet; without a connection the site falls back to static
versions and demo rates.

- `css/taltec.css`: the design system, dark and light themes
- `scripts/`: page behaviour, charts, Three.js scenes, rates and the converter
- `PROMPTS.md`: every prompt used, in order, with a one-line summary of each change
