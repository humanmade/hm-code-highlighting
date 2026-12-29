# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project overview

HM Code Highlighting is a WordPress plugin that adds syntax highlighting to the core Code block. A Code block gets a `language` attribute (a highlight.js language name, or `auto`) and a `highlightScheme` attribute. The block's saved markup does not change; both attributes live only in the block comment, and the front end adds the highlighting when it renders.

## Commands

```bash
npm install
npm run build          # Production build into build/
npm run start          # Watch mode
npm run lint:js        # JavaScript lint
npm run lint:css       # Stylesheet lint
npm run test:unit      # Vitest unit tests in src/test/
composer install
composer lint          # PHP coding standards (the HM standard)
npm run playground:start   # WordPress Playground on port 9400, for the e2e tests
npm run test:e2e           # Playwright tests in tests/e2e/
```

`npm run playground:start` also mounts `tests/e2e/fixtures/mu-plugins` as the site's must-use plugins. The fixture there adds theme.json colour overrides to a request that has `?hmch_theme_json=1`, for `tests/e2e/overrides.spec.js`. It sits under the export-ignored `tests/` directory and is outside the `files` list in `package.json`, so it never reaches the plugin zip.

`npm run build` and `npm run start` first run `bin/generate-scss.js`, which writes the gitignored `src/_schemes.scss` from `src/schemes.json`. Run webpack through those npm scripts, not directly.

## Architecture

### Single sources of truth

- `src/schemes.json` holds the colour roles and the built-in light and dark palettes. `bin/generate-scss.js` turns it into SCSS, webpack copies it to `build/schemes.json` for PHP, and the unit tests check every colour for a 4.5:1 contrast.
- `src/languages.json` holds the supported languages and their labels. `src/languages.js` imports the grammar for each, and webpack copies the file to `build/languages.json` for the PHP language check. `src/` is export-ignored, so PHP only ever reads from `build/`.

### JavaScript (`src/`)

- `tokens.js`: `getTokens( text, language )` runs highlight.js, then maps its scope classes to colour roles (`ROLES`) and returns `{ start, end, role }` offsets into the source text. Both the front end and the editor use it.
- `view.js` to `build/view.js`: the front end script. It wraps token ranges of `pre.wp-block-code > code[data-hm-language]` in `<span class="hm-code-token hm-code-<role>">` by splitting text nodes, so existing inline elements stay and the text never changes. It also exposes `window.hmCodeHighlighting.highlight( root )`.
- `editor.js` to `build/editor.js`: the editor script.
- `style.scss` to `build/style.css`: the role colours and the scheme classes. It loads on the front end and in the editor canvas.
- `editor-canvas.scss` to `build/editor-canvas.css`: `::highlight()` rules for the editor's CSS Custom Highlight API colouring.

`webpack.config.js` names the four entries, so the stylesheets come out as `style.css` and `editor-canvas.css`, and drops the empty script and asset file webpack emits for them.

### PHP

- `hm-code-highlighting.php` only requires the files in `inc/` and calls `bootstrap()`.
- `inc/namespace.php`: registers the two attributes on `core/code`, filters `render_block_core/code` to add classes and `data-hm-language` with `WP_HTML_Tag_Processor`, registers the assets on `init`, and enqueues the front end stylesheet and script only when a highlighted block renders. Plain Code blocks are left alone and load nothing.
- `inc/colors.php` (namespace `HM\Code_Highlighting\Colors`): works out the `--hm-code-auto-<role>` variables for the `theme` scheme. It reads the Code block gradient or background from theme.json (`styles.blocks.core/code.color`, else the site's `styles.color`; a gradient is measured by its colour stops), picks the built-in light or dark palette by the mean luminance, then swaps in theme palette colours that are close in hue and reach 4.5:1 against every stop. Palette colours are only used when every colour of the painting background parses (hex, opaque rgb()/rgba(), or a palette reference to one); if any gradient stop or the solid colour doesn't, the background is unmeasured and every role uses the built-in colours, with light or dark taken from the next measurable background (or light). A background set only in theme CSS can't be measured, so the docs point those themes at `--hm-code-theme-<role>` or the light and dark schemes. Roles that theme.json sets under `settings.custom.code.theme` are not auto-picked.

### Colour schemes

The `pre` gets `hm-code-highlighting hm-code-scheme-<scheme>`, and the scheme class defines `--hm-code-<role>` variables that the token classes use.

- `theme`: each role uses the first value that is set. That is `--hm-code-theme-<role>` in the theme's CSS, then theme.json `settings.custom.code.theme.<role>` (core prints `--wp--custom--code--theme--<role>`), then the computed `--hm-code-auto-<role>`. It has no `background` or `text` key and sets neither on the block. The background and text colour come from the theme's normal Code block styles (theme.json `styles.blocks.core/code.color`, or theme CSS), `inc/colors.php` only measures the theme.json value.
- `light`, `dark`, `system`: the built-in palettes, which also set the background and text colour unless the block has its own colours. Each of their values, including `background` and `text`, reads `--hm-code-<scheme>-<key>`, then theme.json `settings.custom.code.<scheme>.<key>`, then the built-in value. `system` uses the light values, and the dark values under `prefers-color-scheme: dark`.

`src/style.scss` builds all of this from the generated map in `src/_schemes.scss`. The keys are every role, plus `background` and `text` for `light` and `dark`. `src/test/style.test.js` compiles it and checks the shape.

Filters: `hm_code_highlighting_default_scheme` (the site default, `theme` unless changed) and `hm_code_highlighting_theme_colors` (the computed role colours).

## Conventions

- Tabs for indentation. PHP follows the HM coding standards, JavaScript follows `@wordpress/eslint-plugin`.
- Docblocks say what the code does in simple terms. Reasoning goes in commit messages.
- `__VERSION__` in the plugin header is replaced by the release workflow. Don't edit it. See `RELEASE.md`.
