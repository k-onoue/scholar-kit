# Agent instructions

[Back to Admin](../Admin.md) · [Setup](installation.md) · [Editing](guide.md) · [Publishing](publishing.md) · [Customize](customization.md) · [Options](options.md) · [Architecture](architecture.md) · [Development](development.md) · **Agent rules**

This note defines what coding agents may change and what must be checked before publishing. Add any rules specific to your own site below.

> [!IMPORTANT]
> Read the [architecture guide](architecture.md) and inspect the relevant files before making edits. Keep the first preview simple: a new user should be able to preview a site with just a name and a short bio.

## Scope

- **Project boundaries:** Work inside the current project only. Leave other Obsidian vaults, existing sites and system settings alone.
- **Template privacy and sample data:** In the template repository, use fictional profiles and photos cleared for distribution. Remove location metadata and original photo filenames. Exclude:
  - personal drafts and account identifiers
  - credentials and verification files
  - analytics destinations and absolute local paths
- **Protecting user content:** Safeguard existing content in personal copies. When changing the data structure, include both a migration for existing content and tests for it.
- **Separating outputs:** Keep previews, publishing and CV generation separate. Verify that public output excludes drafts, CV contact details and plugin settings.
- **Publishing authority:** Publish or push to a remote only within the scope of the user's request.
- **Dependencies and documentation:** Before adding a required dependency, check how it affects users who only need the basic site. Document workflow changes in `WebsiteCMS/AGENTS/` and keep [AGENTS.md](../../AGENTS.md) as an index.

## Verification

- Follow the [development guide](development.md) to test affected features and inspect the public output.
- Review the [publishing guide](publishing.md) before distributing changes to the template.
