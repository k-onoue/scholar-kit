# Customize your site

Edit text and photos in [Admin](../Admin.md). To change the layout or add fields with a coding agent, open the whole project so it can see both the content and the site code.

## Where to make changes

| Change | Where to start |
| --- | --- |
| Name and bio | Admin → **Profile** |
| Experience, education, awards and grants | Admin → **Profile.yaml** → [Background](guide.md#Background). Set `web: true` on each entry you want to show on the homepage. |
| News, Softwares and Links | Admin → **Profile.yaml**. Copy the relevant fields from the [example profile](../../examples/Profile-with-CV.yaml). |
| Browser icon | Replace [favicon.png](../favicon.png) with a square PNG. |
| Public URL, clock and copyright year | Edit [config/site.yaml](../../config/site.yaml). Set `clockOffsetHours` to `9` for Japan Standard Time. The default `copyrightYear` is the current year. |
| Colors and fonts | [app.css](../../site/src/app.css) and [app.html](../../site/src/app.html) |
| Homepage layout and sections | [Homepage](../../site/src/routes/+page.svelte) and [components](../../site/src/lib/components/) |
| Section order | Check `sections` in [catalog.mjs](../../cms/sync/catalog.mjs) and the navigation in the header. |

## Footer and license

The footer shows the copyright year and the name from your profile, followed by “Powered by ScholarKit, a template by Keisuke Onoue.” ScholarKit links to the GitHub repository and the author's name links to his site. Edit [Footer.svelte](../../site/src/lib/components/Footer.svelte) to change the wording or layout.

The code, documentation and five sample photos are available under the [Apache License 2.0](../../LICENSE). You can set separate terms for your own writing and photos. The author link is part of the template design. For redistribution requirements, see [Section 4 of the license](https://www.apache.org/licenses/LICENSE-2.0) and [NOTICE](../../NOTICE).

## Working with a coding agent

Review the [agent instructions](agent-instructions.md) and ask your agent to read [AGENTS.md](../../AGENTS.md) in the project root. Describe the change and what should stay the same. Adapt either of these examples to your site.

> Make links dark green in the light theme. Keep the dark theme and my writing unchanged. Check the result at mobile and desktop widths. Leave publishing to me.

> Add an optional affiliation field to Profile. Show it below my name when filled in and keep the current layout when it is blank. Make sure older profiles still work. Update the editing guide and tests.

Check the result with **Preview** and inspect the public files with **Export**. See [optional features](options.md) for additional tools.
