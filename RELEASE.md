# HM Code Highlighting Release Process

This document describes the automated release process for the HM Code Highlighting plugin.

## Overview

The plugin uses GitHub Actions for testing, pull request previews and releases. Nothing is built on a branch: previews and releases are both built by a workflow run.

- **PR Preview**: every pull request gets a "Preview in Playground" button.
- **Automated Testing**: Playwright tests run on every push using WordPress Playground.
- **Release Automation**: a workflow you run by hand versions the plugin, tags it once and publishes a GitHub release with the plugin ZIP.

## PR Preview Workflow

Previews use [action-wp-playground-pr-preview](https://github.com/WordPress/action-wp-playground-pr-preview) and two workflows.

1. **PR Playground Preview Build** runs on each pull request with a read-only token. It replaces `__VERSION__` with `pr-<number>-<short SHA>`, builds the plugin, and makes `hm-code-highlighting.zip`. It also writes a blueprint from `blueprint.json`, with PHP 8.3, the latest WordPress and a step that installs the ZIP. Both are saved as a run artifact.
2. **PR Playground Preview Publish** is triggered when the build run completes. It uploads the ZIP to the shared `ci-artifacts` pre-release and adds the Playground button to the pull request description. It keeps the ZIPs from the last two commits of each pull request and deletes older ones.

The button opens Playground on a sample post with highlighted Code blocks.

GitHub runs `workflow_run` workflows from the default branch, so a change to the publish workflow only takes effect once it is on `main`. Splitting the work in two keeps the write token away from pull request code, so pull requests from forks get a preview too. Their built ZIP becomes public on the `ci-artifacts` pre-release.

## Release Workflow

Releases come from the `release.yml` workflow, which you run by hand from the Actions tab. Given a version such as `1.3.2`, it:

1. Checks the version format, and stops if that version is already released.
2. Checks out `main` and writes the version into the `Version:` line of `hm-code-highlighting.php`.
3. Builds the plugin and creates `hm-code-highlighting.zip`.
4. Commits the versioned plugin file and the `build/` directory on a commit off `main`, and tags that commit as `1.3.2`.
5. Publishes a GitHub release for the tag, with generated release notes and the ZIP attached.

`main` keeps the `__VERSION__` placeholder. The release commit is only reachable from its tag.

Tags are never moved, deleted or force-pushed. Packagist rejects a tag that changes after it is published, so each version is tagged exactly once.

The ZIP has the same name in every release, so `https://github.com/humanmade/hm-code-highlighting/releases/latest/download/hm-code-highlighting.zip` always gets the newest stable release. The Playground link in the README uses it. Pre-releases are not "latest", and neither is the `ci-artifacts` pre-release.

## Prerequisites

Before creating a release, make sure `main` is ready:

- All changes are merged and reviewed.
- Tests pass on `main`. The Playwright tests run on every pull request and push.
- Reviewers have tried the pull request preview.

## Creating a Release

1. **Decide on version number** following semantic versioning:
   - **Major** (X.0.0): Breaking changes
   - **Minor** (x.Y.0): New features, backwards compatible
   - **Patch** (x.y.Z): Bug fixes, backwards compatible

   Tags have no `v` prefix, for example `1.3.2`. A pre-release such as `1.4.0-beta.1` (alpha, beta or RC) is published as a GitHub pre-release.

2. **Run the Release workflow**
   - Go to [Actions → Release](https://github.com/humanmade/hm-code-highlighting/actions/workflows/release.yml)
   - Click "Run workflow" and enter the version without a leading `v`
   - Or from the command line: `gh workflow run release.yml -f version=1.3.2`

   The workflow builds from `main`, or from the existing tag when it resumes a failed release. Run it from `main` in the form, because the workflow file itself comes from the branch you pick.

3. **Verify the release**
   - Check the release page to confirm the ZIP file is attached
   - Download and inspect the ZIP to ensure:
     - Version in plugin header is correct
     - Build assets are included
     - Development files are excluded

## What Gets Included in the ZIP

The ZIP comes from `npm run plugin-zip`, which uses the `files` list in `package.json`. It includes:
- `hm-code-highlighting.php` (with the version filled in)
- `inc/` directory (the PHP code)
- `build/` directory (compiled JavaScript and CSS, plus the colour and language lists that PHP reads)
- `README.md`

Everything else is left out, including `src/`, `tests/`, `node_modules/`, `.github/` and configuration files.

Composer installs from the tag instead. The tag holds the repository at the release commit, including `build/`. Files marked `export-ignore` in `.gitattributes` are left out of Composer's dist archives.

## Versioning Strategy

The plugin uses `__VERSION__` as a placeholder in the main plugin file:

```php
/**
 * Plugin Name: HM Code Highlighting
 * Version: __VERSION__
 */
```

The release workflow replaces this placeholder on the release commit only. This ensures:
- Single source of truth (the version entered when running the workflow, recorded once in the tag)
- No manual version updates required
- Consistent versioning across releases

## Troubleshooting

**The workflow says the version "is already released"**
- That version already has a tag and a release. Tags are never moved, so pick a new version.

**The workflow failed after it pushed the tag**
- Run it again with the same version. It finds the tag without a release, and publishes the release from the tag's own files.

**The workflow says "A draft release … exists"**
- A run that stopped while publishing can leave a draft release. Check it, then publish it or delete it and run the workflow again. The workflow never deletes a draft itself, because someone may have prepared it by hand.

**The workflow failed before it pushed the tag**
- Nothing was published. Fix the problem on `main` and run it again.

**"Plugin header on main has no Version: __VERSION__ placeholder"**
- The header line in `hm-code-highlighting.php` on `main` must be exactly ` * Version: __VERSION__`.
