# How ScholarKit works

[Back to Admin](../Admin.md) · [Agent instructions](agent-instructions.md) · [Editing guide](guide.md)

ScholarKit is the complete website template. Open only the [WebsiteCMS](../) folder in Obsidian to edit content and use Admin. Open the entire project in your code editor or coding agent for development.

The documentation lives in `WebsiteCMS/AGENTS/`. In Obsidian's Reading view, the WebsiteCMS plugin reveals source files outside the vault in Finder and opens local PDFs directly.

```mermaid
flowchart TD
    A["WebsiteCMS / Admin"] --> B["Profile.yaml, Articles, Photos, publications.bib and favicon.png"]
    B --> C["Validate input and check visibility"]
    C --> D["Build a temporary site"]
    C --> E["Rebuild the public site"]
    D --> F["Preview or Preview Post"]
    E --> G["Export to publish/"]
    G --> H{"Review destination and files"}
    H -->|Publish| I["Dedicated GitHub Pages repository"]
    H -->|Cancel| J["Keep files locally"]
    B --> M["Manual demo build from sample content"]
    M --> N["Verify dist/pages/"]
    N --> O["Project Pages via GitHub Actions"]
    B --> K["Generate CV if requested"]
    K --> L["Local PDF"]
```

| Location | Purpose |
| --- | --- |
| [WebsiteCMS/AGENTS](agent-instructions.md) | Guides, design notes and agent instructions. Excluded from public files. |
| [WebsiteCMS/Admin.md](../Admin.md) | The plugin supplies buttons and forms. Bases supplies the checkboxes in the posts table. |
| [WebsiteCMS/Profile.yaml](../Profile.yaml) | Name, bio, News, Links, CV and Softwares. Each experience, education, award or grant entry controls its own homepage visibility. |
| [WebsiteCMS/Articles](../Articles/) | Markdown posts and their images in `images/<post filename without extension>/`. |
| [WebsiteCMS/Photos](../Photos/) and [publications.bib](../publications.bib) | All supported homepage photos and all publications. |
| [config/site.yaml](../../config/site.yaml) | Public URL, clock, copyright year and analytics settings. |
| [cms/plugin](../../cms/plugin/) | Obsidian controls, forms and previews. The Node.js entry point is `obsidian.mjs`. |
| [cms/sync](../../cms/sync/) and [cms/images](../../cms/images/) | Validation, content selection, image processing, previews and exports. |
| [site/src](../../site/src/) | SvelteKit pages, post rendering and styles. |
| [cms/publish](../../cms/publish/) | Checks the files and destination, then sends the site via Git. |
| [cv](../../cv/) | Optional PDF generation. The website builds without TeX or Python. |
| [examples](../../examples/) | Fictional entries for reference. ScholarKit reads them only if you copy them into the active files. |

## From editing to publishing

When you click a button in Admin, the plugin passes the action to `cms/plugin/obsidian.mjs`. The build selects the relevant post content and public fields. SvelteKit renders the HTML, skipping empty sections and their navigation links. Each post has a URL of the form `/blog/slug/`.

**Preview** builds a temporary site accessible only on your computer. **Preview Post** can include the selected draft. **Export** and **Publish…** each select public content afresh. Before sending files, Publish checks that the file list and contents still match what you reviewed. It uses a temporary Git repository for the transfer.

## Project demo

The [demo build](../../cms/publish/demo.mjs) uses the same public content filter as Export. It passes a demo flag only to the temporary build. [Build settings](../../cms/sync/settings.mjs) supply the full demo URL for the sitemap and its path for SvelteKit, page links and Markdown. Theme and font size preferences use separate keys on the shared origin.

The [manual workflow](../../.github/workflows/demo-pages.yml) deploys the verified `dist/pages/` artifact to the project repository. It does not call the Git publisher used by Admin. See the [demo guide](publishing.md#Demo) for the destination and review steps.

## Generated files

`WebsiteCMS/.obsidian/plugins/website-tools/` holds an installed copy of the plugin. Edit the source in `cms/plugin/`. The build can replace `site/content/`, `site/static/blog/`, generated icons, `publish/` and `dist/pages/`. Keep source files and backups elsewhere.
