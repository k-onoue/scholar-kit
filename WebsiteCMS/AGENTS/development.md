# Development

[Back to Admin](../Admin.md) · [Setup](installation.md) · [Editing](guide.md) · [Publishing](publishing.md) · [Customize](customization.md) · [Options](options.md) · [Architecture](architecture.md) · **Development** · [Agent rules](agent-instructions.md)

Read the [agent instructions](agent-instructions.md) and [architecture guide](architecture.md) before editing. Run all commands from the project root.

## Setup

1. Install dependencies and initialize the workspace with `npm ci` followed by `npm run setup`.
2. After editing plugin source files in `cms/plugin/`, run `npm run website:install` and reopen the Obsidian vault to load the updated copy.

## Commands

### Local development and checks

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server. Restart it after editing source content. |
| `npm test` | Tests content, image conversion, draft exclusion and Git publishing against a local repository. |
| `npm run check` | Checks Svelte components and types. |
| `npm run website:check` | Previews the planned sync changes without modifying files. |
| `npm run website:sync` | Syncs content and reformats the original YAML and BibTeX files. Also invokes PDF generation tools if a CV is configured. |

### Standard root site

| Command | What it does |
| --- | --- |
| `npm run build` then `npm run verify:public` | Builds the public site into `publish/` and checks allowed paths and posts. |
| `npm run test:browser` | Tests the built site and posts in Chrome at mobile and desktop widths in both themes. |

### Project demo (`/scholar-kit/`)

| Command | What it does |
| --- | --- |
| `npm run build:pages` then `npm run verify:pages` | Builds the [project demo](publishing.md#Demo) in `dist/pages/` and checks public files, local links, stylesheets, images, icons and sitemap URLs. |
| `npm run test:pages` | Runs Chrome against a server mounted only at `/scholar-kit/`, checking navigation, direct article visits and isolation from root-site display preferences. |

### Optional CV

| Command | What it does |
| --- | --- |
| `uv run python -m unittest discover -s cv/scripts` | Runs the CV unit tests after changes to PDF generation. |

> [!TIP]
> When changing site paths, build and test **both** the regular root site and the project demo. Browser test commands accept a screenshot folder after `--` (for example, `npm run test:pages -- dist/demo-screenshots`). Keep screenshots outside the deployment folder.

## Test a fresh clone

After committing template changes, clone the repository to a separate location with `git clone` and verify the first-time user experience:

1. Follow the [installation guide](installation.md).
2. Test **Preview** with only a name and bio.
3. Test **Export** with background entries, a post and photos.
4. Confirm that CV-only details stay out of the public files.

## License notices

Keep [LICENSE](../../LICENSE) and [NOTICE](../../NOTICE) in the repository. During the build, ScholarKit creates `LICENSE.txt` and `NOTICE.txt` and collects license notices for libraries bundled by Vite into `THIRD-PARTY-NOTICES.txt`. Send only the generated site to the public host.
