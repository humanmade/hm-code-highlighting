# AGENTS.md

Instructions for coding agents working on HM Code Highlighting. `CLAUDE.md` has the architecture and commands.

## Show the change working with video

Highlighting is live and interactive: tokens are coloured as you type, the language and scheme controls change the result, and the editor swaps between a highlighted preview and the editable block when you select it. A screenshot of one frame can't show that. When you show that a change works, record a video. Use a screenshot only for something that doesn't change, such as a settings panel or the colours of a finished block.

Record any change that affects the editor or the front end: typing and live highlighting, the language dropdown, the scheme setting, the selected and unselected states, and anything that runs `view.js`.

### Recording

Playwright records a video of each test when `HMCH_VIDEO` is set:

```bash
HMCH_VIDEO=1 npx wp-scripts test-playwright --reporter=list tests/e2e/editor.spec.js
```

Each test's video is saved as `test-results/<test name>/video.webm`. Keep the run to the tests that show the change, so the videos are short.

For a walkthrough that no test covers, write a short Playwright script that opens a browser context with `recordVideo: { dir, size }`, does the steps, and closes the context to save the file.

Tips for a useful recording:

- Type the code with a visible delay, so the colours appear as the text grows.
- For the language dropdown, open it, choose a language and show the colours change.
- For the selected and unselected states, click into the block and then click away.
- For schemes, show the same block under each choice, and under a dark `prefers-color-scheme` for the system scheme.

### Sharing

Attach the videos to the pull request description. GitHub accepts `.webm`, `.mp4` and `.mov` up to 10 MB. Convert or trim with `ffmpeg` if a file is too large, for example `ffmpeg -i video.webm -vf scale=960:-2 video.mp4`. Say in one line what each video shows.

## Test against the right WordPress versions

CI runs the e2e suite on every WordPress and PHP version in the matrix in `.github/workflows/playwright-tests.yml`. `blueprint.json` must not set `preferredVersions`, because a version there overrides the `--wp` and `--php` flags. To test a version locally, pass the same flags as CI:

```bash
npx @wp-playground/cli server --blueprint=blueprint.json --wp=6.9 --php=8.2 --port=9400 --auto-mount --mount=./tests/e2e/fixtures/mu-plugins:/wordpress/wp-content/mu-plugins
```

Check which version is running before you trust a result. The RSS feed shows it in its generator tag: `curl -sL -b /dev/null 'http://127.0.0.1:9400/?feed=rss2' | grep generator`.

Run the server in the background, note its process ID, and kill it by that ID when you finish. Check that `pgrep -f wp-playground` returns nothing afterwards.
