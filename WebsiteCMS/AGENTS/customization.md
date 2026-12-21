# Customize your site

[Back to Admin](../Admin.md) · [Setup](installation.md) · [Editing](guide.md) · [Publishing](publishing.md) · **Customize** · [Options](options.md) · [Architecture](architecture.md) · [Development](development.md) · [Agent rules](agent-instructions.md)

Edit text and photos in [Admin](../Admin.md). When changing the layout or adding fields with a coding agent, open the entire repository so the agent can see both the content and the site code.

## Where to make changes

| What to change | Where to start |
| --- | --- |
| Name and bio | Admin → **Profile** |
| Experience, education, awards and grants | Admin → **Profile.yaml** → [Background](guide.md#Background) (set `web: true` on entries shown on the homepage) |
| News, Softwares and Links | Admin → **Profile.yaml** (copy fields from the [example profile](../../examples/Profile-with-CV.yaml)) |
| Browser icon | Replace [favicon.png](../favicon.png) with a square PNG |
| Public URL, clock offset and copyright year | [config/site.yaml](../../config/site.yaml) — set `clockOffsetHours: 9` for JST; `copyrightYear` defaults to the current year |
| Colors and fonts | [app.css](../../site/src/app.css) and [app.html](../../site/src/app.html) |
| Homepage layout and sections | [Homepage](../../site/src/routes/+page.svelte) and [components](../../site/src/lib/components/) |
| Section order | `sections` in [catalog.mjs](../../cms/sync/catalog.mjs) and header navigation |

## Footer and license

- **Default footer text:** Displays the copyright year and your profile name, followed by “Powered by ScholarKit, a template by k-onoue.” (linking to the GitHub repository and the author's site). Edit [Footer.svelte](../../site/src/lib/components/Footer.svelte) to change wording or layout.
- **License:** The code, documentation and five sample photos are licensed under the [Apache License 2.0](../../LICENSE). You may choose separate terms for your own writing and photos. The author link is part of the template design; for redistribution requirements, see [Section 4 of the license](https://www.apache.org/licenses/LICENSE-2.0) and [NOTICE](../../NOTICE).

## Working with a coding agent

Review the [agent instructions](agent-instructions.md) and ask your agent to read [AGENTS.md](../../AGENTS.md) in the project root. Clearly state what should change and what should stay the same.

**Example — restyle a theme:**

> Make links dark green in the light theme. Keep the dark theme and my writing unchanged. Check the result at mobile and desktop widths. Leave publishing to me.

**Example — add a new field:**

> Add an optional affiliation field to Profile. Show it below my name when filled in and keep the current layout when it is blank. Make sure older profiles still work. Update the editing guide and tests.

Verify changes with **Preview** and inspect the output with **Export**. See [optional features](options.md) for additional tools.
