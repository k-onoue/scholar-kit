# Publish your site

[Back to Admin](../Admin.md) · [Setup](installation.md) · [Editing](guide.md) · **Publishing** · [Customize](customization.md) · [Options](options.md) · [Architecture](architecture.md) · [Development](development.md) · [Agent rules](agent-instructions.md)

ScholarKit supports two separate publishing workflows:

- **Personal site (domain root):** Use **Export** and review the files before running **Publish…** in Admin.
- GitHub Actions deploys the [project demo](#Demo) at `/scholar-kit/` on each push to `main` in `k-onoue/scholar-kit`. You can also start a deployment manually.

## Before you publish

- **Replace fictional entries:** Review the [background entries](guide.md#Background) and [sample photos and post](guide.md#Samples). If you change only your name, the sample experience, education, awards and grants remain published under your name.
- **Check public posts:** Use **Preview** to inspect your name, links, photos and posts. Anyone with the URL can read a post marked **Published**, even if **Home** is unchecked.
- **Inspect the export folder:** Choose **Export → Open folder** to inspect `publish/`. Export includes all homepage photos and all BibTeX entries. If any image could not be converted, check the original file listed in the export summary for embedded location data.
- **Keep a private backup:** Each export replaces `publish/`. Back up the entire project separately — including drafts, source files, CV and plugin.

## Set up GitHub Pages

1. **Create a repository:** [Create a new public GitHub repository](https://github.com/new) named `username.github.io` (replace `username` with your GitHub username). Leave README, license and `.gitignore` unchecked. If you already have a site there, see [Alternatives](#Alternatives).
2. **Check Git:** Run `git --version` in Terminal and follow any prompts to install developer tools. If you can already push to GitHub over HTTPS, skip step 3.
3. **Authenticate with GitHub CLI:**
   - Install the [GitHub CLI](https://cli.github.com/) and run [`gh auth login`](https://cli.github.com/manual/gh_auth_login).
   - Choose **GitHub.com**, **HTTPS** and browser sign-in, and allow Git to use your GitHub credentials.
   - If you are signed in but Git cannot authenticate, run [`gh auth setup-git`](https://cli.github.com/manual/gh_auth_setup-git).
   - Never store tokens in your notes or configuration files.
4. **Save your destination:** In Admin, click **Publish…**, enter only your GitHub username and click **Save destination**. This writes your public URL to [config/site.yaml](../../config/site.yaml) without uploading any files.
5. **Review and push:** Click **Publish…** again, verify the destination and file list, and click **Publish to GitHub**. ScholarKit pushes the reviewed files plus a `.website-pages` marker file to the `main` branch.
6. **Enable Pages:** On GitHub, open **Settings → Pages**. Set the [publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) to **Deploy from a branch**, select `main` and `/(root)`, and save. Once deployed, visit `https://username.github.io/`.

## Publish an update

1. Open **Preview**, then **Publish…**.
2. Review the destination and changes, then click **Publish to GitHub**.
   - Updates use the commit message `save`. If nothing changed, ScholarKit skips the commit.

> [!NOTE]
> Each deployment replaces the entire site in the dedicated repository. Keep `.website-pages` and avoid editing files directly on GitHub — ScholarKit stops if it detects an unrelated site or multiple branches. Remember that deleted files may remain in Git history.

## Alternatives

For an existing site or a custom domain:

1. Set `url` in [config/site.yaml](../../config/site.yaml) to your public URL without a trailing slash or path component (for example, `https://example.org`).
2. Click **Export**.
3. Upload only the contents of `publish/` to your static host.

Admin and the standard build target the domain root only. The project demo below uses a separate build for a single subpath.

## Demo

The ScholarKit project demo belongs to [k-onoue/scholar-kit](https://github.com/k-onoue/scholar-kit) at `https://k-onoue.github.io/scholar-kit/`. Leave the personal site repository, its Pages settings and its files untouched.

> [!WARNING]
> **Do not use Admin → Publish… for this demo.** That button targets a dedicated user site at the domain root.

### Review locally

From a fresh clone, run `npm ci`, then build and verify the demo artifact from the project root:

```sh
npm run build:pages
npm run verify:pages
npm run test:pages
```

`test:pages` launches Chrome to serve and test a local copy under `/scholar-kit/`. The demo build replaces only `dist/pages/`, leaving `publish/` and [config/site.yaml](../../config/site.yaml) intact.

Before deploying, inspect [WebsiteCMS](../) as well as the rendered output. The build checks for the bundled sample name, post and photo collection:

| Included in the demo artifact | Excluded from the demo artifact |
| --- | --- |
| **Your Name**, fictional bio and seven public background entries | Drafts and source notes |
| Three homepage photos and **An Autumn Walk by the River** (with two photos) | Plugin settings |
| Footer link to the ScholarKit repository | CV-only fields and PDF |
| Site assets, icons, web manifest, `404.html`, sitemap, `robots.txt` and license notices | Analytics (disabled) |

The public source repository is visible separately from the rendered site — keep personal information out of commits to this repository.

### Deploy the demo

1. Confirm that `origin` is `https://github.com/k-onoue/scholar-kit.git`. For initial setup, select **GitHub Actions** as the source in [this project's Pages settings](https://github.com/k-onoue/scholar-kit/settings/pages) and leave the custom domain blank.
2. After review and approval, push the changes to `main`. The push starts the [demo workflow](../../.github/workflows/demo-pages.yml) automatically.
3. Follow the run in [Actions → Deploy ScholarKit demo](https://github.com/k-onoue/scholar-kit/actions/workflows/demo-pages.yml). The workflow checks the repository, branch and Pages URL, builds from the pushed commit, verifies the output and uploads only `dist/pages/`.
4. Once deployment succeeds, open `https://k-onoue.github.io/scholar-kit/` and visit `https://k-onoue.github.io/scholar-kit/blog/20251018_riverside/` directly. Confirm that the photos render and that **Back to Posts** and **Home** stay under `/scholar-kit/`.

To redeploy without a new push, open **Actions → Deploy ScholarKit demo → Run workflow**, select `main` and click **Run workflow**.

If a destination check fails, verify the project repository and its Pages source before retrying. Keep the personal site repository and its settings untouched.

See GitHub's guides for [Pages publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site), [Pages workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) and [manual workflow runs](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow).
