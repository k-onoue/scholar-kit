# Edit your site in WebsiteCMS

[Back to Admin](../Admin.md) · [Setup](installation.md) · **Editing** · [Publishing](publishing.md) · [Customize](customization.md) · [Options](options.md) · [Architecture](architecture.md) · [Development](development.md) · [Agent rules](agent-instructions.md)

Open [Admin](../Admin.md) in Reading view to manage your profile, posts, photos and publications. Previews stay on your computer until you choose to publish.

## Your first page

1. In **Profile**, edit **Name** and **About**, then click **Save**. Your bio supports paragraphs, emphasis and links — keep your email address in the CV contact field instead.
2. Click **Preview**. After making edits, click **Refresh** to reload the preview.
3. Click **Export** to build the public files into `publish/`, then choose **Open folder** to inspect them. If you use a hosting service other than GitHub Pages, upload only the contents of this folder.
4. To publish with GitHub Pages, follow the [publishing steps](#Publishing).

## Background

Open **Profile.yaml** in Admin and edit the lists under `cv`. The template starts with fictional entries; list yours in the order you want them to appear.

| Section | YAML list | Title field |
| --- | --- | --- |
| Experience | `experience` | `position` |
| Education | `education` | `degree` |
| Awards | `awards` | `title` |
| Grants | `grants` | `title` |

Give each entry a `period` (year or date range) and an `organization` (institution, awarding body or funder). Use a `description` list for details such as a thesis title or research project:

```yaml
  grants:
    - period: 2025–2026
      title: Graduate Research Grant
      organization: Example Education Foundation
      description:
        - "Project: Drawing the neighborhood from memory"
      web: true
```

- **Show on homepage and CV:** Set `web: true`. **Background** in the navigation jumps to the first visible entry.
- **CV only:** Set `web: false` or omit `web`.
- **Remove from both:** Delete the entry. Use `[]` for an empty list.
- **Privacy defaults:** The homepage hides **Background** when all entries are private. CV contact details, research interests, languages and the PDF never appear on the site.

Verify the result with **Preview**. To generate a PDF, see the [CV setup instructions](options.md#CV).

## Samples

The initial export includes three homepage photos and two photos inside [An Autumn Walk by the River](../Articles/20251018_riverside.md). Open **Preview** and select the post under **Posts** to inspect them.

- **Homepage photos:** Click **Photos** to locate the three `sample-*.webp` files. Replace them or move them out of the folder.
- **Post images:** The sample post uses images in `Articles/images/20251018_riverside/`. Only images referenced in a post are exported with it.
- **Sample post visibility:** Clear **Published** in the Admin table to keep the post local. Clearing **Home** alone hides it from the homepage, but leaves it accessible at its public URL.

## Posts

1. Click **New Draft**, choose **Posts** and enter a title.
   - **Slug (URL ending):** ScholarKit prefixes the date to a short name. If left blank, it derives the slug from the title (falling back to `post` if there are no Latin letters or digits). Keep the slug stable after publishing so links do not break.
2. Write the article body and adjust frontmatter properties as needed.
   - **Language:** New posts default to `lang: en`. Change it to the post's language code when writing in another language (for example, `ja` for Japanese).
   - **Images:** Paste images directly into the note or drag them in from Finder. (The **Photos** button opens the separate homepage gallery folder.)
3. Click **Preview Post** to view the article while it is still a draft.
4. Use the checkboxes in Admin to control visibility:
   - **Published:** Includes the post in the next public build.
   - **Home:** Lists the post on the homepage.
   - **Pinned:** Keeps one published post at the top of the list.

To unpublish a post, clear **Published** and publish the site again.

## Photos, publications and updates

- **Photos:** Includes every WebP, PNG, JPEG, GIF and AVIF file directly inside the folder. Check images for embedded location data before adding them.
- **Favicon:** Replace [favicon.png](../favicon.png) with a square PNG (at least 512 × 512 pixels recommended).
- **Publications:** Includes every BibTeX entry in `publications.bib`. Leave the file empty to hide the section.
- **News and Softwares:** In **New Draft**, select **News** or **Softwares**. Edit the new entry in **Profile.yaml**, use `YYYY-MM-DD` dates, and set both `published` and `homepage` to `true` to display it.
- **Post image conversion:** ScholarKit converts post images to WebP when possible. If conversion fails, the original file is included in the export and listed during review — check it for location metadata and browser support.

## Publishing

These steps apply to a personal site at the domain root. To deploy the ScholarKit sample under `/scholar-kit/`, follow the [demo workflow](publishing.md#Demo).

1. Create an empty public GitHub repository named `username.github.io` (replace `username` with your GitHub username). Leave README and license options unchecked.
2. Configure Git authentication using the [publishing guide](publishing.md).
3. Click **Publish…**, enter your GitHub username and click **Save destination**. This saves the address locally without uploading files.
4. Verify your homepage and posts, then click **Publish…** again. Review the URL and file list and click **Publish to GitHub**.
5. On the first publish, open **Settings → Pages** on GitHub, choose **Deploy from a branch**, select `main` and `/(root)`, and save. Verify the live site once deployed.

> [!WARNING]
> **Keep a separate private backup of the entire project**, including drafts and source files. Files removed from the live site may remain in its public Git history.

See [optional features](options.md) for CV generation and analytics.

## Troubleshooting

- **Missing Admin buttons:** Confirm you are in Reading view and the **WebsiteCMS** plugin is enabled.
- **Missing posts table:** Enable the **Bases** core plugin under **Settings → Core plugins**.
- **Preview failure:** Check the file and field named in the error message. You can rerun setup without overwriting your work.

[Back to Admin](../Admin.md)
