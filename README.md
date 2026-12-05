# How RSA actually works — an interactive course

Ten short lessons, each with a live widget and a two-question quiz. Vanilla HTML/CSS/ES modules:
no dependencies, no build step. Available in English, 中文, हिन्दी, Español and Français.

**Live:** [rsa-course.stcui.workers.dev](https://rsa-course.stcui.workers.dev/)

## Lessons

| # | Lesson | Widget |
|---|--------|--------|
| 1 | The big idea: two keys | Alice → Eve → Bob message flow |
| 2 | Clock arithmetic (mod) | Modular wheel with +, −, ×, ^ |
| 3 | Primes and the modulus n | Pick p, q; see n and φ(n) |
| 4 | Euler's totient φ(n) | Coprime grid |
| 5 | Finding d (extended Euclid) | Step-by-step table |
| 6 | Encrypt and decrypt | Per-byte ciphertext table |
| 7 | Fast modular exponentiation | Square-and-multiply steps |
| 8 | Why textbook RSA is not enough | Determinism demo + real RSA-OAEP via WebCrypto |
| 9 | Breaking small keys | Factor a random toy key and recover d |
| 10 | Signatures | Real 2048-bit RSASSA-PKCS1-v1_5, our BigInt vs WebCrypto |

The toy key used throughout is the classic p = 61, q = 53, n = 3233, e = 17, d = 2753.
**Toy sizes are for learning only — never use this code to protect real data.**

## Run locally

```sh
npm run dev      # static server on http://localhost:8080
npm test         # node --test (math, signatures vs Node crypto, i18n parity)
```

## Deploy to Cloudflare

```sh
npm run deploy   # wrangler deploy (Workers Static Assets, ./public)
```

Or point Cloudflare Pages at the repo with output directory `public` and no build command.
`public/_headers` ships a strict CSP (no inline scripts or styles).

## Layout

```
public/
  index.html, css/style.css, _headers
  js/
    rsa.js          BigInt math: modPow, egcd, Miller–Rabin, PKCS#1 v1.5 encoding
    store.js        shared message state
    i18n.js         t() / tn() / rich()
    locales/*.js    en (reference), zh, hi, es, fr
    quizzes.js      correct answers (text lives in locales)
    widgets/*.js    one module per lesson
tests/              rsa, i18n, and translation-key coverage tests
```

## Translations

`en.js` is the reference. The other locales were machine-written and have not been reviewed by
native speakers; `tests/i18n.test.mjs` checks key parity, placeholders and quiz indices.
To add a language, copy `en.js`, translate the values, and register it in `js/i18n.js`.
