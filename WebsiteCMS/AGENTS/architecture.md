# How ScholarKit works

[Back to Admin](../Admin.md) · [Setup](installation.md) · [Editing](guide.md) · [Publishing](publishing.md) · [Customize](customization.md) · [Options](options.md) · **Architecture** · [Development](development.md) · [Agent rules](agent-instructions.md)

ScholarKit separates **content editing** from **site code** within one repository:

- **In Obsidian:** Open only the [WebsiteCMS](../) folder to edit content and use Admin.
- **In a code editor or coding agent:** Open the entire project repository to inspect and edit templates, scripts and tests.

The documentation lives in `WebsiteCMS/AGENTS/`. When reading these guides in Obsidian's Reading view, the WebsiteCMS plugin reveals repository files outside the vault in Finder and opens local PDFs directly.

## Data flow

```mermaid
flowchart TD
    subgraph Obsidian["Obsidian vault (WebsiteCMS/)"]
        A["Admin.md"] --> B["Profile.yaml, Articles, Photos, publications.bib, favicon.png"]
    end

    subgraph Build["Validation & build"]
        B --> C["Validate input & filter visibility"]
        C --> D["Temporary build"]
        C --> E["Public build"]
    end

    subgraph Personal["Personal site"]
        D --> F["Preview or Preview Post"]
        E --> G["Export to publish/"]
        G --> H{"Review destination & files"}
        H -->|Publish| I["Dedicated GitHub Pages repo"]
        H -->|Cancel| J["Keep files locally"]
    end

    subgraph Demo["Project demo"]
        B --> P["Push to main or run the workflow manually"]
        P --> M["Build demo with sample content"]
        M --> N["Verify dist/pages/"]
        N --> O["GitHub Actions → Project Pages"]
    end

    subgraph OptionalCV["Optional CV"]
        B --> K["Generate CV if requested"]
        K --> L["Local PDF"]
    end
```

## Directory map

### Content (Obsidian vault)

| Location | Purpose |
| --- | --- |
| [WebsiteCMS/AGENTS](agent-instructions.md) | Guides, design notes and agent instructions. Excluded from public output. |
| [WebsiteCMS/Admin.md](../Admin.md) | Control panel note. The WebsiteCMS plugin supplies buttons and forms; Bases supplies the posts table checkboxes. |
| [WebsiteCMS/Profile.yaml](../Profile.yaml) | Name, bio, News, Links, CV and Softwares. Each experience, education, award or grant entry controls its own homepage visibility (`web`). |
| [WebsiteCMS/Articles](../Articles/) | Markdown posts and their images under `images/<post filename without extension>/`. |
| [WebsiteCMS/Photos](../Photos/) | Supported homepage gallery images. |
| [WebsiteCMS/publications.bib](../publications.bib) | All BibTeX publication entries. |

### Site, configuration and code

| Location | Purpose |
| --- | --- |
| [config/site.yaml](../../config/site.yaml) | Public URL, clock offset, copyright year and analytics settings. |
| [cms/plugin](../../cms/plugin/) | Obsidian UI controls, forms and previews. Node.js entry point: `obsidian.mjs`. |
| [cms/sync](../../cms/sync/) and [cms/images](../../cms/images/) | Input validation, content selection, image processing, previews and exports. |
| [cms/publish](../../cms/publish/) | Output verification, destination checks, demo build and Git publisher. |
| [site/src](../../site/src/) | SvelteKit pages, post rendering and styles. |
| [cv](../../cv/) | Optional PDF generation. The website builds without TeX or Python. |
| [examples](../../examples/) | Fictional reference entries. ScholarKit reads them only if copied into active files. |

## From editing to publishing

Clicking a button in Admin passes the action to `cms/plugin/obsidian.mjs`. The build selects the relevant post content and public fields, then SvelteKit renders static HTML — omitting empty sections and their navigation links. Posts are served at `/blog/<slug>/`.

- **Preview:** Builds a temporary site accessible only on your computer.
- **Preview Post:** Same local preview, but can include the currently selected draft.
- **Export:** Selects public content afresh and writes the static output to `publish/`.
- **Publish…:** Selects public content afresh, verifies that the file list and contents still match what you reviewed, and pushes via a temporary Git repository.

## Project demo

The [demo build](../../cms/publish/demo.mjs) applies the same public content filter as Export while keeping demo settings isolated:

- It passes a demo flag only to the temporary build.
- [Build settings](../../cms/sync/settings.mjs) supply the full demo URL for the sitemap and its subpath for SvelteKit, page links and Markdown.
- Theme and font size preferences use separate storage keys on the shared origin.
- The [demo workflow](../../.github/workflows/demo-pages.yml) runs on each push to `main` in `k-onoue/scholar-kit` and can also be started manually on `main`. It deploys the verified `dist/pages/` artifact to the project's GitHub Pages site independently of Admin's Git publisher.

See the [demo guide](publishing.md#Demo) for destination checks and review steps.

## Generated files

Edit source files only — never edit installed or generated copies directly:

- **Installed plugin copy:** `WebsiteCMS/.obsidian/plugins/website-tools/` is overwritten from `cms/plugin/`.
- **Overwritten build outputs:** `site/content/`, `site/static/blog/`, generated icons, `publish/` and `dist/pages/` may be replaced by builds. Keep source files and backups elsewhere.
