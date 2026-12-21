# Optional features

[Back to Admin](../Admin.md) · [Setup](installation.md) · [Editing](guide.md) · [Publishing](publishing.md) · [Customize](customization.md) · **Options** · [Architecture](architecture.md) · [Development](development.md) · [Agent rules](agent-instructions.md)

Obsidian and Node.js are enough to build the basic site. Install the tools below only if you need them.

## CV

You can display background entries on the website without installing any PDF tools. To generate a PDF CV (black text and thin rules on white paper; empty sections and headings are omitted):

1. **Edit your data:** Open **Profile.yaml** in Admin and replace the entries under `cv`. Control homepage visibility for each [background entry](guide.md#Background) and set `web` / `cv` flags per link. Contact details, research interests and languages stay CV-only. See the [example profile](../../examples/Profile-with-CV.yaml) and [sample BibTeX entries](../../examples/publications.bib).
2. **Install PDF tools on your Mac:**
   - Install `uv`, Python 3.12+, FontTools (`fonttools` command), XeLaTeX and `latexmk`.
   - Install Poppler (`pdftoppm`) if you want page-image previews.
   - Run `uv sync` from the project root to install Python dependencies.
3. **Add fonts (and optional portrait):**
   - Place `HankenGrotesk[wght].ttf` and `HankenGrotesk-Italic[wght].ttf` in `~/Library/Fonts/`.
   - For Japanese text, also add `NotoSansJP[wght].ttf` and install `xeCJK`.
   - To include a portrait photo, provide `cv/profile.pdf`.
4. **Render:** Reopen Admin and click **Preview CV**, then **Save CV** to write `cv/resume.pdf` (or run `npm run cv` in Terminal).

### How CV rendering works

The [profile converter](../../cms/sync/profile.mjs) selects CV-specific fields; the [renderer](../../cv/scripts/render_cv.py) combines them with BibTeX entries and fills in the [LaTeX template](../../cv/templates/cv-template.tex.tpl). XeLaTeX compiles the PDF in a temporary folder, and previews convert each page to an image. Your CV email address and PDF stay off the website.

### Grouping publications by BibTeX `keywords`

| Keyword | Website group | CV group |
| --- | --- | --- |
| `journal` | Journal Articles | JOURNAL ARTICLES |
| `international` | International Conferences | INTERNATIONAL CONFERENCES |
| `domestic` | Domestic Conferences | DOMESTIC CONFERENCES |
| `preprint`, `preprints`, `under-review` | Preprints / Under Review | PREPRINTS |
| `non-archival` | Workshop / Academic Presentations | ACADEMIC PRESENTATIONS (NON-ARCHIVAL) |
| `workshop` | Workshop / Academic Presentations | OTHER PUBLICATIONS *(unless also `non-archival`)* |
| *(unmatched)* | Other Publications | OTHER PUBLICATIONS |

Customize these mappings in the [website code](../../site/src/lib/content/publications.ts) and [CV layout](../../cv/templates/cv-layout.json).

## Images

- **Post images:** ScholarKit normally converts post images to WebP. To support iPhone HEIC/HEIF photos and BMP files, install ImageMagick with a `magick` command that can read those formats. If conversion fails, the original file is exported — check browser support and embedded metadata before publishing.
- **Homepage photos:** WebP, PNG, JPEG, GIF and AVIF files in **Photos** are used unchanged. Check file sizes and location metadata before adding them.

## Analytics

Analytics are disabled by default. Note that the site loads typefaces from Google Fonts and some icons from cdnjs.

- **GoatCounter:** Set your public URL first, then open **WebsiteCMS: Analytics** from the Obsidian command palette. Enter your site code (stored in [config/site.yaml](../../config/site.yaml)) and a token with permission to read statistics (stored in your Mac's Keychain). Publish again to start counting visits on the configured site.
- **Google Search Console:** Verify ownership of your site, then set `searchConsole: true` in [config/site.yaml](../../config/site.yaml). Reopen Admin to reveal a link to the Search Console dashboard.
