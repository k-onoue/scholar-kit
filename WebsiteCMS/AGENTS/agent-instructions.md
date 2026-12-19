# Agent instructions

[Back to Admin](../Admin.md) · [Editing guide](guide.md) · [Architecture](architecture.md) · [Development](development.md)

This note tells coding agents what they can change and what to check before publishing. Add any rules specific to your site here.

Keep the first preview simple. A new user should be able to preview a site with just a name and a short bio. Read the [architecture guide](architecture.md) and inspect the relevant files before editing.

## Scope

- Work inside the current project. Leave other Obsidian vaults, existing sites and system settings alone.
- Use fictional profiles and photos cleared for distribution in the template. Remove location metadata and original photo filenames. Exclude personal drafts, account identifiers, credentials, verification files, analytics destinations and absolute local paths.
- Protect existing content in personal copies. When changing the data structure, include a migration for existing content and tests for it.
- Keep previews, publishing and CV generation separate. Check that public output excludes drafts, CV contact details and plugin settings. Publish or push to a remote only within the scope of the user's request.
- Before adding a required dependency, check how it affects people using only the basic site. Document workflow changes in `WebsiteCMS/AGENTS/` and keep [AGENTS.md](../../AGENTS.md) as an index.

## Verification

Follow the [development guide](development.md) to test the affected features and check the public output. Review the [publishing guide](publishing.md) before distributing the template.
