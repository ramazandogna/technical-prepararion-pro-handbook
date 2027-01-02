<div align="center">

<a href="https://ramazandogna.github.io/technical-prepararion-pro-handbook/"><img src="docs/gorsel/masa.webp" alt="Temrin home screen: greeting, daily streak, news bulletin and study cards over an Istanbul skyline" width="100%"></a>

# Temrin

**A free operating system for technical interviews.**<br>
You write, draw or code your answer first. Then you look. Then you decide if you learned it.

[![Stars](https://img.shields.io/github/stars/ramazandogna/technical-prepararion-pro-handbook?style=flat&logo=github&label=stars&color=c8432f)](https://github.com/ramazandogna/technical-prepararion-pro-handbook/stargazers)
[![CI](https://github.com/ramazandogna/technical-prepararion-pro-handbook/actions/workflows/temrin.yml/badge.svg?branch=main)](https://github.com/ramazandogna/technical-prepararion-pro-handbook/actions/workflows/temrin.yml)
[![News](https://github.com/ramazandogna/technical-prepararion-pro-handbook/actions/workflows/haber.yml/badge.svg?branch=main)](https://github.com/ramazandogna/technical-prepararion-pro-handbook/actions/workflows/haber.yml)
[![Last commit](https://img.shields.io/github/last-commit/ramazandogna/technical-prepararion-pro-handbook?color=26657f)](https://github.com/ramazandogna/technical-prepararion-pro-handbook/commits/main)
![Vue 3](https://img.shields.io/badge/Vue-3-42b883?logo=vuedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Rust](https://img.shields.io/badge/Rust-collector-b7410e?logo=rust&logoColor=white)

[**Open Temrin**](https://ramazandogna.github.io/technical-prepararion-pro-handbook/) ·
[English UI](https://ramazandogna.github.io/technical-prepararion-pro-handbook/en/) ·
[Türkçe README](README.tr.md) ·
[What's new](CHANGELOG.md) ·
[Contribute](CONTRIBUTING.md)

</div>

## Why

Reading answers feels like learning. In an interview you have to produce them. _Temrin_ is an old Turkish word for practice: you repeat a piece until your hand knows it. So every question here asks for your attempt before it shows its own.

- **561 questions in 26 topics**, from React and Java to system design, operating systems and behavioural rounds. Each one has graded hints, a 30 second answer and a full explanation.
- **Five ready paths** you can edit, or a list you build yourself.
- **No account, no tracking, no paid tier.** Your records stay in your browser.

The interface and every question are in Turkish and English. Hints and answers are in Turkish for now.

## A look around

|                                                                                                  |                                                                                               |
| ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| ![Library: shelves of books, one for each topic](docs/gorsel/kitaplik.webp)                      | ![Paths: six maps, each a different interview goal](docs/gorsel/yollar.webp)                   |
| **Library.** Every topic is a book. The ribbon hangs lower as you learn.                         | **Paths.** Maps with stops, ordered for the job you want.                                     |
| ![Question screen with note, drawing and code tools](docs/gorsel/soru.webp)                      | ![Home screen at night over Cappadocia](docs/gorsel/gece.webp)                                |
| **Study.** Note, drawing board and code editor side by side. Pen and touch work too.             | **Desk.** Six living Turkish wallpapers, ten palettes, light that follows the time of day.    |

<p align="center">
  <img src="docs/gorsel/telefon-masa.webp" alt="Phone: home screen" width="24%">
  <img src="docs/gorsel/telefon-kitaplik.webp" alt="Phone: library" width="24%">
  <img src="docs/gorsel/telefon-yollar.webp" alt="Phone: paths" width="24%">
  <img src="docs/gorsel/telefon-haberler.webp" alt="Phone: news" width="24%">
</p>

## What is inside

| | |
| --- | --- |
| **Streak** | A flame next to your name that grows with every day you study. |
| **News** | AI, frameworks, languages and tools, refreshed four times a day and translated into Turkish by an open model. |
| **Guestbook** | The last 20 short notes from people at the same desk, with tags and reactions. |
| **Notch** | Notifications and music controls live at the top of the screen. |
| **Offline** | Install it as an app. Every question works without a connection. |
| **Sync** | Optional. Set a password and continue on another device. Data is encrypted before it leaves yours. |
| **Keyboard** | <kbd>⌘K</kbd> or <kbd>Ctrl K</kbd> searches everything. |

## How it is built

There is no application server. The site is static files, and everything that changes comes from two small places.

```mermaid
flowchart LR
  subgraph GitHub
    M[Markdown questions] -->|build| P[GitHub Pages]
    R[Rust collector<br>every 6 hours] -->|open translation model| N[(news branch)]
  end
  P --> A[Temrin in your browser]
  N --> A
  A <-->|encrypted sync<br>guestbook notes| T[(textdb.dev)]
  A <--> L[(localStorage<br>IndexedDB)]
```

| Layer | Choice |
| --- | --- |
| Interface | Vue 3, TypeScript (strict), Pinia, vue-router, hand written CSS |
| Design tokens | [rei-kit](https://www.npmjs.com/package/rei-kit) palettes |
| Build | Vite, a prerendered page for every question, a service worker |
| News | Rust collector and TranslateGemma on llama.cpp, inside GitHub Actions |
| Privacy | Web Crypto encrypts on the device, the sync service sees only ciphertext |
| Tests | Vitest, Playwright on desktop and phone sizes, type and content checks on every push |

## Run it

For contributors. See the [license](#license) first.

You need Node.js 22.18 or later.

```sh
git clone https://github.com/ramazandogna/technical-prepararion-pro-handbook.git
cd technical-prepararion-pro-handbook
npm install
npm run dev
```

<details>
<summary>Checks and builds</summary>

```sh
npm run build                        # production site in dist/
npm run test:icerik                  # question files
npm run type-check                   # types
npm test                             # unit tests
npx playwright install chromium      # once
npm run build && npm run test:uctan  # browser tests
cargo test --manifest-path rust/Cargo.toml
```

A push to `main` is published only when all checks pass.

</details>

## Join in

The fastest way to help is a question you were really asked. [Open an issue](https://github.com/ramazandogna/technical-prepararion-pro-handbook/issues/new/choose), or read [CONTRIBUTING.md](CONTRIBUTING.md) and send the Markdown file yourself. Corrections and translated answers are just as welcome.

If Temrin helped you prepare, a star makes it easier for the next person to find.

## License

All rights reserved. The code is public to read, not to reuse: you need written permission to use, copy or distribute any part of it. The live site is free for everyone. See [LICENSE](LICENSE).

---

<div align="center">
Designed and built by <a href="https://ramazandogna.com">Ramazan Doğan</a>
</div>
