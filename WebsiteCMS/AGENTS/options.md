# Optional features

Obsidian and Node.js are enough to build the basic site. Add the tools below only when you need them.

## CV

1. Open **Profile.yaml** in Admin and replace the entries under `cv`. Choose which [background entries](guide.md#Background) to show on the homepage. Contact details, research interests and languages appear only in the CV. Each link has separate `web` and `cv` settings. See the [example profile](../../examples/Profile-with-CV.yaml) and [sample BibTeX entries](../../examples/publications.bib).
2. On the Mac that will generate the PDF, install uv, Python 3.12 or newer, FontTools, XeLaTeX and latexmk. The preview also uses `pdftoppm` from Poppler. Run `uv sync` in the project root to install the Python libraries. Check that the `fonttools` command is available.
3. Put `HankenGrotesk[wght].ttf` and `HankenGrotesk-Italic[wght].ttf` in `~/Library/Fonts/`. For Japanese text, add `NotoSansJP[wght].ttf` and install xeCJK. To include a portrait, supply `cv/profile.pdf`.
4. Reopen Admin and click **Preview CV**. Click **Save CV** to write `cv/resume.pdf`. You can also run `npm run cv` in Terminal.

The [profile converter](../../cms/sync/profile.mjs) selects the CV fields. The [renderer](../../cv/scripts/render_cv.py) combines them with the BibTeX entries and fills in the [LaTeX template](../../cv/templates/cv-template.tex.tpl). XeLaTeX creates a PDF in a temporary folder. The preview turns each page into an image. The CV email address and PDF stay off the website.

Use BibTeX `keywords` such as `journal`, `international`, `domestic` and `preprint` to group publications. The `non-archival` keyword places an entry under presentations. Unmatched entries go under Other Publications. Adjust the groups in the [website code](../../site/src/lib/content/publications.ts) and [CV layout](../../cv/templates/cv-layout.json).

The CV uses black text and thin rules on a white page. Empty sections disappear along with their headings. You can display background entries on the site without installing any PDF tools.

## Images

ScholarKit normally converts post images to WebP. For HEIC or HEIF photos from an iPhone and for BMP files, install ImageMagick with a `magick` command that can read those formats. If conversion fails, the export includes the original file. Check browser support and embedded metadata before publishing.

The homepage uses WebP, PNG, JPEG, GIF and AVIF files from **Photos** unchanged. Check file sizes and location data before adding them.

## Analytics

Analytics are off by default. The site uses Google Fonts for typefaces and cdnjs for some icons.

- **GoatCounter**. Set your public URL, then open **WebsiteCMS: Analytics** in the Obsidian command palette. Enter your site code and a token with permission to read statistics. The site code goes in [config/site.yaml](../../config/site.yaml) and the token goes in your Mac's Keychain. Publish again to start counting visits on the configured site.
- **Google Search Console**. Verify ownership of your site, then set `searchConsole` to `true` in the same configuration file. Reopen Admin to see a link to the site's Search Console dashboard.
