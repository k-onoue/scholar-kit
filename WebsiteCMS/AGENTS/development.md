# Development

Read the [agent instructions](agent-instructions.md) and [architecture guide](architecture.md) before editing.

## Run checks

Run commands from the project root. For initial setup, run `npm ci` followed by `npm run setup`. After changing the plugin, run `npm run website:install` and reopen the vault to load the new copy.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server. Restart it after editing the source content. |
| `npm test` | Tests content, image conversion, draft exclusion and Git publishing against a local repository. |
| `npm run check` | Checks Svelte components and types. |
| `npm run build` followed by `npm run verify:public` | Builds the public files and checks allowed paths and posts. |
| `npm run test:browser` | Tests the built site and posts in Chrome at mobile and desktop widths in both themes. |
| `uv run python -m unittest discover -s cv/scripts` | Runs the CV tests after changes to PDF generation. |

`npm run website:check` shows the planned changes. The development command `npm run website:sync` also reformats the original YAML and BibTeX files. If a CV is configured, it uses the PDF generation tools as well.

## Test a fresh clone

After committing template changes, use `git clone` in a separate location and follow the [installation guide](installation.md). Test **Preview** with only a name and bio. Test **Export** with background entries, a post and photos. Check that CV-only details stay out of the public files.

Keep [LICENSE](../../LICENSE) and [NOTICE](../../NOTICE) in the repository. The build creates `LICENSE.txt` and `NOTICE.txt` and collects license notices for libraries bundled by Vite in `THIRD-PARTY-NOTICES.txt`. Send only the generated site to the public host.
