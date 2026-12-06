# sv

Everything you need to build a Svelte project, powered by [`sv`](https://github.com/sveltejs/cli).

## Creating a project

If you're seeing this, you've probably already done this step. Congrats!

```sh
# create a new project
npx sv create my-app
```

To recreate this project with the same configuration:

```sh
# recreate this project
npx sv@1.1.1 create --template minimal --types ts --install npm diftar
```

## Adding features

Add features to your project with `sv add`:

```sh
npx sv add
```

For example, to add Tailwind CSS:

```sh
npx sv add tailwindcss
```

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```sh
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

## Building

To create a production version of your app:

```sh
npm run build
```

You can preview the production build with `npm run preview`.

## Deploying to GitHub Pages

This project is published with the default GitHub Actions **"Static HTML"** workflow
(`.github/workflows/static.yml`). That workflow has no build step — it uploads the
repository itself as the site — so the prerendered output is committed at the
repository root (`index.html`, `_app/`, …).

To publish changes:

```sh
npm run deploy # build the site and copy the static output to the repo root
```

Then commit everything (including the generated files at the root) and push to
`main`. The workflow deploys the repository contents to GitHub Pages.

One-time setup: in the repository settings, set **Pages → Source** to
**GitHub Actions**.

> Note: the app uses [adapter-static](https://svelte.dev/docs/kit/adapter-static)
> with `prerender = true` (see `src/routes/+layout.ts`), so the entire site is
> plain static files. Asset URLs are relative, so it also works under a subpath
> like `https://liam-h.github.io/diftar/`.
