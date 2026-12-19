# Edit your site in WebsiteCMS

Open [Admin](../Admin.md) in Reading view. Use **Profile** to save your name and bio, then click **Preview**. The preview stays on your computer.

## Your first page

1. In **Profile**, edit **Name** and **About** and click **Save**. Your bio can include paragraphs, emphasis and links. Keep your email address in the CV contact field.
2. Click **Preview**. After you edit the site, click **Refresh** to see the changes.
3. Click **Export** to create the public files. Choose **Open folder** to inspect them. If you use a different hosting service, upload only the contents of this folder.
4. To use GitHub Pages, follow the [publishing steps](#Publishing).

## Background

Open **Profile.yaml** in Admin and edit the lists under `cv`. The template starts with fictional entries. List yours in the order you want them to appear.

| Section | List | What to enter |
| --- | --- | --- |
| Experience | `experience` | Your job title in `position` |
| Education | `education` | Your degree or program in `degree` |
| Awards | `awards` | The name of the award in `title` |
| Grants | `grants` | The name of the grant in `title` |

Give each entry a `period` (a year or date range) and an `organization` (the institution, awarding body or funder). Use a `description` list for details such as a thesis title or research project.

```yaml
  grants:
    - period: 2025–2026
      title: Graduate Research Grant
      organization: Example Education Foundation
      description:
        - "Project: Drawing the neighborhood from memory"
      web: true
```

- Set `web: true` to include the entry and its description on both the homepage and the CV. **Background** in the navigation jumps to the first visible entry.
- Set `web: false` or omit `web` to keep an entry in the CV only. Delete the entry to remove it from both places. Use `[]` for an empty list.
- The homepage omits **Background** when all entries are private. CV contact details, research interests, languages and the PDF stay off the site.

Check the homepage with **Preview**. To generate a PDF, follow the [CV setup instructions](options.md#CV).

## Samples

The first export includes three homepage photos and two photos in [An Autumn Walk by the River](../Articles/20251018_riverside.md). Open **Preview** and select the post under **Posts**.

- Click **Photos** to find the three `sample-*.webp` files. Replace them with your own photos or move them out of the folder.
- The sample post uses photos in `Articles/images/20251018_riverside/`. Only images referenced in a post are exported with it.
- To keep the sample post locally, clear **Published** in the Admin table. Clearing **Home** alone leaves the post accessible at its public URL.

## Posts

1. Click **New Draft**, select **Posts** and enter a title. The slug is the last part of the post URL. ScholarKit adds the date to a short name. If you leave the slug blank, ScholarKit derives it from the title and falls back to `post` if the title yields no Latin letters or digits. Keep the slug stable after publishing to preserve links.
2. Write in the new note. New posts use `lang: en` by default. For a post in another language, change the `lang` property to its language code, such as `ja` for Japanese. Paste images directly into the post or drag them in from Finder. The **Photos** button opens the separate homepage collection.
3. Click **Preview Post** to see the post while it is still a draft.
4. In Admin, check **Published** to include the post in the next public build. Check **Home** to list it on the homepage. You can mark one published post as **Pinned** to keep it first.

To take a post down, clear **Published** and publish the site again.

## Photos, publications and updates

- **Photos** includes every WebP, PNG, JPEG, GIF and AVIF file directly inside the folder. Check the files for location data before adding them.
- Replace [favicon.png](../favicon.png) with a square PNG. We recommend at least 512 × 512 pixels.
- **Publications** includes every BibTeX entry. Leave the file empty to hide the section.
- In **New Draft**, select **News** or **Softwares**. Edit the entry in **Profile.yaml** and set both `published` and `homepage` to `true` to display it. Use `YYYY-MM-DD` for dates.
- ScholarKit converts post images to WebP when possible. If conversion fails, the original file goes into the export and its name appears during review. Check the original for location metadata and confirm that your browser can display the format.

## Publishing

These steps are for a personal site at the domain root. To deploy the ScholarKit sample under `/scholar-kit/`, follow the [demo workflow](publishing.md#Demo).

1. Create an empty public GitHub repository dedicated to this site. Use your GitHub username in place of `username` in `username.github.io`. Leave the README and license options unchecked.
2. Set up Git authentication using the [publishing guide](publishing.md).
3. Click **Publish…**, enter your GitHub username and click **Save destination**. This saves the address locally.
4. Check the homepage and posts. Click **Publish…** again, review the URL and files, then click **Publish to GitHub** to send them.
5. The first time, go to **Settings → Pages** on GitHub and select **Deploy from a branch**, `main` and `/(root)`. Save and check the public site after deployment.

**Keep a separate private backup of the whole project, including drafts and source files.** Files you remove from the live site may remain in its public Git history.

See [optional features](options.md) for CV generation and analytics.

## Troubleshooting

If buttons are missing, check Reading view and the WebsiteCMS plugin. If the posts table is missing, enable the Bases core plugin. If a preview fails, check the file and field in the error message. You can rerun setup without overwriting your work.

[Back to Admin](../Admin.md)
