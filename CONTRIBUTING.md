# Contributing

Thank you for helping. You can write issues and pull requests in Turkish or English.

Temrin is not open source. By sending a contribution you agree to the terms in [LICENSE](LICENSE).

## Add or fix a question

1. Questions are Markdown files in `content/sorular/<topic>/<id>.md`. Use [a finished one](content/sorular/react/react-state-snapshot-batching.md) as your model.
2. Follow the format in [content/SOZLESME.md](content/SOZLESME.md). Answers are written in Turkish, the question itself in both languages.
3. Check facts that depend on a version against the official documentation.
4. Run `npm run test:icerik`.

Write in your own words. Do not copy text from books, courses or paid question banks.

## Change the app

1. Open an issue first if the change is large, so we can agree on the shape.
2. Every visible sentence goes through `t('…')` and needs an English line in `src/alan/sozluk.ts`. A test fails if one is missing.
3. A screen must fit without scrolling when it opens. Long lists and answers may scroll.
4. Run the checks before you push:

```sh
npm run type-check
npm test
npm run build && npm run test:uctan
```

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org), for example `fix(library): keep the page after going back`.

## Report a problem

Tell us the device, the browser and the steps. A screenshot helps. Do not put your sync password or code in an issue.
