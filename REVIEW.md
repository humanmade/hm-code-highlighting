# Review

## What failure looks like here
- Code text changed or lost when highlighting (front end splits text nodes; editor must never touch RichText DOM).
- Block validation errors or attributes lost on save (attributes live only in the block comment).
- Editor highlight ranges stale, leaked or misaligned across edits, moves, reloads or blocks.
- Colours unreadable, or theme styles overridden when the theme scheme should defer to them.
- Assets loading on pages without a highlighted block.

## Always check
- Generated CSS from `npm run build` (src/_schemes.scss is generated), not just style.scss.
- Specificity of scheme rules vs core `:root :where(.wp-block-code)`, `.has-background`, `.has-text-color`.
- PHP auto-picking (inc/colors.php) stays consistent with every CSS override layer.
- e2e assertions check the colour or range content, not only that something exists.
- Fixtures under tests/ stay export-ignored and outside package.json `files`.

## Paths that need a person
- .github/workflows/ (release tags, PR preview publishing with a write token)
- bin/, webpack.config.js (build output shape)

## Skip
- package-lock.json, composer.lock, build/, src/_schemes.scss, vendor/, node_modules/

## Nits
- Cap 3. Wording-only comments are not nits.

## Learned
- 2026-12-29 inc/colors.php measurement must fail closed: a gradient with any unparsed stop (hsl/oklch, named, transparent, translucent, custom var, var() fallback) counts as unmeasured, not measured by its parseable subset. README promises contrast against every stop.
- 2026-12-29 Live Range boundaries inside any moved DOM node collapse (DOM spec), so editor highlight redraws must cover moves of the block and every ancestor (src/editor/use-code-highlights.js), not just sibling order. Recurred rounds 2 and 3.
