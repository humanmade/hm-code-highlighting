# HM Code Highlighting

[![Playwright Tests](https://github.com/humanmade/hm-code-highlighting/actions/workflows/playwright-tests.yml/badge.svg)](https://github.com/humanmade/hm-code-highlighting/actions/workflows/playwright-tests.yml)
[![Lint](https://github.com/humanmade/hm-code-highlighting/actions/workflows/lint.yml/badge.svg)](https://github.com/humanmade/hm-code-highlighting/actions/workflows/lint.yml)

HM Code Highlighting adds syntax highlighting to the core Code block, with language auto-detection and colours that follow your theme.

https://github.com/user-attachments/assets/3b43ef4d-aef0-45c4-8031-046cc6ccfecb

[**Try it on WordPress Playground**](https://playground.wordpress.net/#eyJsYW5kaW5nUGFnZSI6Ii8/cD0xMDAiLCJwcmVmZXJyZWRWZXJzaW9ucyI6eyJwaHAiOiI4LjMiLCJ3cCI6ImxhdGVzdCJ9LCJmZWF0dXJlcyI6eyJuZXR3b3JraW5nIjp0cnVlfSwibG9naW4iOnRydWUsInN0ZXBzIjpbeyJzdGVwIjoiaW5zdGFsbFBsdWdpbiIsInBsdWdpblppcEZpbGUiOnsicmVzb3VyY2UiOiJ1cmwiLCJ1cmwiOiJodHRwczovL2dpdGh1Yi5jb20vaHVtYW5tYWRlL2htLWNvZGUtaGlnaGxpZ2h0aW5nL3JlbGVhc2VzL2xhdGVzdC9kb3dubG9hZC9obS1jb2RlLWhpZ2hsaWdodGluZy56aXAifSwib3B0aW9ucyI6eyJhY3RpdmF0ZSI6dHJ1ZX19LHsic3RlcCI6Imluc3RhbGxUaGVtZSIsInRoZW1lRGF0YSI6eyJyZXNvdXJjZSI6IndvcmRwcmVzcy5vcmcvdGhlbWVzIiwic2x1ZyI6InR3ZW50eXR3ZW50eWZpdmUifSwib3B0aW9ucyI6eyJhY3RpdmF0ZSI6dHJ1ZX19LHsic3RlcCI6InJ1blBIUCIsImNvZGUiOiI8P3BocFxucmVxdWlyZSAnL3dvcmRwcmVzcy93cC1sb2FkLnBocCc7XG5cbiRjb250ZW50ID0gPDw8J0hUTUwnXG48IS0tIHdwOnBhcmFncmFwaCAtLT5cbjxwPlRoZXNlIGJsb2NrcyB1c2UgdGhlIGNvcmUgQ29kZSBibG9jayB3aXRoIGEgbGFuZ3VhZ2UgY2hvc2VuLiBUaGUgbGFzdCBvbmUgdXNlcyB0aGUgZGFyayBzY2hlbWUuPC9wPlxuPCEtLSAvd3A6cGFyYWdyYXBoIC0tPlxuXG48IS0tIHdwOmNvZGUge1wibGFuZ3VhZ2VcIjpcInBocFwifSAtLT5cbjxwcmUgY2xhc3M9XCJ3cC1ibG9jay1jb2RlXCI+PGNvZGU+Jmx0Oz9waHBcbi8vIEdyZWV0IHNvbWVvbmUgYnkgbmFtZS5cbmZ1bmN0aW9uIGdyZWV0KCBzdHJpbmcgJG5hbWUgKTogc3RyaW5nIHtcblx0cmV0dXJuIHNwcmludGYoICdIZWxsbywgJXMhJywgJG5hbWUgKTtcbn1cblxuZWNobyBncmVldCggJ1dvcmxkJyApOzwvY29kZT48L3ByZT5cbjwhLS0gL3dwOmNvZGUgLS0+XG5cbjwhLS0gd3A6Y29kZSB7XCJsYW5ndWFnZVwiOlwiYXV0b1wifSAtLT5cbjxwcmUgY2xhc3M9XCJ3cC1ibG9jay1jb2RlXCI+PGNvZGU+Y29uc3QgdG90YWwgPSBbIDEsIDIsIDMgXS5yZWR1Y2UoICggc3VtLCBuICkgPSZndDsgc3VtICsgbiwgMCApO1xuXG4vLyBMb2dzIDYuXG5jb25zb2xlLmxvZyggYFRvdGFsOiAkeyB0b3RhbCB9YCApOzwvY29kZT48L3ByZT5cbjwhLS0gL3dwOmNvZGUgLS0+XG5cbjwhLS0gd3A6Y29kZSB7XCJsYW5ndWFnZVwiOlwiY3NzXCIsXCJoaWdobGlnaHRTY2hlbWVcIjpcImRhcmtcIn0gLS0+XG48cHJlIGNsYXNzPVwid3AtYmxvY2stY29kZVwiPjxjb2RlPi53cC1ibG9jay1jb2RlIHtcblx0Ym9yZGVyLXJhZGl1czogNHB4O1xuXHRjb2xvcjogIzFlMjQzMDtcblx0cGFkZGluZzogMWVtO1xufTwvY29kZT48L3ByZT5cbjwhLS0gL3dwOmNvZGUgLS0+XG5IVE1MO1xuXG53cF9pbnNlcnRfcG9zdCggW1xuXHQnaW1wb3J0X2lkJyAgICA9PiAxMDAsXG5cdCdwb3N0X3R5cGUnICAgID0+ICdwb3N0Jyxcblx0J3Bvc3Rfc3RhdHVzJyAgPT4gJ3B1Ymxpc2gnLFxuXHQncG9zdF90aXRsZScgICA9PiAnQ29kZSBoaWdobGlnaHRpbmcgc2FtcGxlJyxcblx0J3Bvc3RfbmFtZScgICAgPT4gJ2NvZGUtaGlnaGxpZ2h0aW5nLXNhbXBsZScsXG5cdCdwb3N0X2NvbnRlbnQnID0+ICRjb250ZW50LFxuXSApO1xuIn1dfQ==)

## Features

- **Extends the core Code block.** There is no new block. A Code block gets two attributes, and its saved markup does not change.
- **Highlighted code variation.** Add it from the inserter, or turn an existing Code block into one.
- **Language dropdown and auto-detect.** Pick a language in the block toolbar, or let the plugin detect it.
- **Live highlighting in the editor.** Code is coloured as you type, using the CSS Custom Highlight API. Browsers without that API show a coloured preview on blocks you are not editing.
- **Colour schemes.** Choose Theme colours, Light, Dark or Match system for each block. Theme colours come from your theme.json palette, and a palette colour is only used when it has 4.5:1 contrast (WCAG AA) against the Code block background or gradient that theme.json sets.
- **Loads only where it is used.** The stylesheet and script load on pages that have a highlighted block, and nowhere else.
- **Keeps your text exact.** Highlighting wraps the text in spans and never changes it. Copy and paste give the original code, and links inside code stay in place.

## Usage

### Add a highlighted block

1. Add the **Highlighted code** block from the inserter.
2. Type or paste your code.
3. Choose a language in the block toolbar, or leave it on **Auto-detect**.
4. Open the **Highlighting** panel in the block sidebar and choose a **Colour scheme**.

### Highlight an existing Code block

1. Select the Code block.
2. Choose **Highlighted code** from the block variations in the sidebar, or from the **Transform** menu.
3. Pick a language and a colour scheme.

To go back to a plain Code block, open the language dropdown and choose **Remove highlighting**.

## Supported languages

Apache, Bash, C, C++, C#, CSS, Diff, Dockerfile, Go, GraphQL, HTTP, INI / TOML, Java, JavaScript, JSON, Kotlin, Less, Lua, Makefile, Markdown, Nginx, Objective-C, Perl, PHP, PHP (with HTML), Plain text, PowerShell, Python, Python REPL, R, Ruby, Rust, SCSS, Shell session, SQL, Swift, Twig, TypeScript, VB.NET, WebAssembly, HTML / XML, YAML.

## Theming

Each colour scheme has a set of colours. The scheme names are `theme`, `light` and `dark`. **Match system** uses the `light` colours, and the `dark` colours when the visitor prefers a dark colour scheme.

Each scheme has these colour keys: `comment`, `keyword`, `string`, `number`, `function`, `type`, `attribute`, `meta`, `addition` and `deletion`. The `light` and `dark` schemes also have `background` and `text`.

Every colour is read from the first of these that is set:

1. A CSS variable in your theme: `--hm-code-<scheme>-<key>`.
2. The theme.json setting `settings.custom.code.<scheme>.<key>`. Core prints it as `--wp--custom--code--<scheme>--<key>`.
3. The plugin default. For `light` and `dark` this is a built-in colour. For `theme` it is a colour picked from your theme palette, or the built-in colour when nothing in the palette fits.

The `theme` scheme has no `background` or `text` key. It takes the background and text colour from your theme's normal Code block styles. The plugin measures the background or gradient that theme.json sets in `styles.blocks.core/code.color`, or else the site's `styles.color`. For a gradient it uses every colour stop, and it picks the light or dark colours by their average lightness. Palette colours are only used when every colour of the background is a hex, `rgb()` or `rgba()` colour with no transparency, or a palette reference to one, and each palette colour reaches 4.5:1 against the background or against every stop of the gradient. If any colour can't be read, such as `hsl()`, `oklch()`, a named colour, `transparent` or a custom property, the built-in colours are used for every key. The light or dark set then follows the next background the plugin can measure, so set the `--hm-code-theme-<key>` variables if that guess is wrong for your theme.

A background that is set only in your theme's CSS can't be measured. In that case set the `--hm-code-theme-<key>` variables, or use the Light or Dark scheme.

```json
{
	"styles": {
		"blocks": {
			"core/code": {
				"color": {
					"background": "var(--wp--preset--color--contrast)",
					"text": "var(--wp--preset--color--base)"
				}
			}
		}
	}
}
```

### theme.json

Use palette presets so the colours follow your palette.

```json
{
	"settings": {
		"custom": {
			"code": {
				"dark": {
					"background": "var(--wp--preset--color--contrast)",
					"text": "var(--wp--preset--color--base)",
					"keyword": "var(--wp--preset--color--accent-1)",
					"function": "var(--wp--preset--color--accent-2)"
				}
			}
		}
	}
}
```

### CSS

```css
:root {
	--hm-code-light-background: #fffdf5;
	--hm-code-light-keyword: #8a2be2;
	--hm-code-dark-string: #9be39b;
}
```

### Filters

Change the scheme that blocks use when they do not choose one. The default is `theme`. The value must be `theme`, `light`, `dark` or `system`.

```php
add_filter( 'hm_code_highlighting_default_scheme', function () {
	return 'system';
} );
```

Change the colours that the `theme` scheme picks. The filter gets an array of CSS values, keyed by role.

```php
add_filter( 'hm_code_highlighting_theme_colors', function ( array $colors ) {
	$colors['keyword'] = 'var(--wp--preset--color--accent-1)';
	return $colors;
} );
```

### Content added by script

The front end script highlights code when the page loads. If your code adds highlighted blocks later, call this on the new content:

```js
window.hmCodeHighlighting.highlight( container );
```

## Installation

Download the latest ZIP from the [Releases page](https://github.com/humanmade/hm-code-highlighting/releases). In WordPress, go to **Plugins > Add New Plugin > Upload Plugin**, upload the ZIP and activate the plugin.

You can also install the plugin with Composer:

```bash
composer require humanmade/hm-code-highlighting
```

The package type is `wordpress-plugin`, so [composer/installers](https://github.com/composer/installers) places it in your plugins directory. Activate it from the WordPress admin.

Requirements: WordPress 6.9 or later and PHP 8.1 or later.

## Development

```bash
npm install
npm run build          # Production build into build/
npm run start          # Watch mode
npm run lint:js        # JavaScript lint
npm run lint:css       # Stylesheet lint
npm run test:unit      # Unit tests
composer install
composer lint          # PHP coding standards
```

The end-to-end tests use [Playwright](https://playwright.dev/) and [WordPress Playground](https://wordpress.github.io/wordpress-playground/). Start Playground in one terminal. The command mounts a fixture plugin that the colour override tests need.

```bash
npm run playground:start
```

Then run the tests in another terminal:

```bash
npm run test:e2e
```

Playground runs on `http://localhost:9400`. To use another address, set `WP_BASE_URL`. Without the fixture mount, the override tests fail. If you start Playground yourself, add this flag:

```bash
--mount=./tests/e2e/fixtures/mu-plugins:/wordpress/wp-content/mu-plugins
```

To record the README video, run `HMCH_VIDEO=1 npx wp-scripts test-playwright tests/e2e/demo.spec.js`.

See [RELEASE.md](RELEASE.md) for pull request previews and releases. See [AGENTS.md](AGENTS.md) for notes on working with coding agents.

## Credits

Highlighting is done by [highlight.js](https://highlightjs.org/), used under the [BSD-3-Clause licence](https://github.com/highlightjs/highlight.js/blob/main/LICENSE).

## License

GPL-2.0-or-later. See [LICENSE](LICENSE).
