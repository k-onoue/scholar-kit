# Publish your site

For a personal site at the domain root, use **Export** and review the files before using **Publish…**. The [ScholarKit demo](#Demo) has its own manual GitHub Actions workflow. Keep an existing personal homepage separate from the demo.

## Before you publish

Review the [fictional background entries](guide.md#Background) and [sample photos and post](guide.md#Samples). If you change only your name, the site will show the sample experience, education, awards and grants under your name.

- Use **Preview** to check your name, links, photos and posts. Anyone with the URL can read a post marked **Published**, even if it is missing from the homepage.
- Choose **Export → Open folder** to inspect `publish/`. The export includes all homepage photos and all BibTeX entries. If an image could not be converted, review the original file listed in the export summary. Check for embedded location data.
- Each export replaces `publish/`. Store a separate private backup of the whole project, including drafts, source files, CV and plugin.

## Set up GitHub Pages

1. [Create a GitHub repository](https://github.com/new) named `username.github.io`, replacing `username` with your GitHub username. Choose **Public**. Keep it empty by skipping the README, license and `.gitignore`. If you already have a site there, see [other hosting options](#Alternatives).
2. In Terminal, run `git --version` and follow any prompts to install the developer tools. If you can already push to GitHub over HTTPS, skip the next step.
3. Install the [GitHub CLI](https://cli.github.com/) and run [`gh auth login`](https://cli.github.com/manual/gh_auth_login). Choose GitHub.com, HTTPS and browser sign-in. Allow Git to use your GitHub credentials. If you are signed in but Git cannot authenticate, [`gh auth setup-git`](https://cli.github.com/manual/gh_auth_setup-git) updates Git authentication on this Mac. Keep tokens out of your notes and configuration files.
4. In Admin, click **Publish…**, enter only your GitHub username and click **Save destination**. ScholarKit saves your public URL in [config/site.yaml](../../config/site.yaml). No files leave your computer at this stage.
5. Click **Publish…** again and review the destination and files. **Publish to GitHub** sends the reviewed site and a marker file called `.website-pages` to the `main` branch.
6. Open **Settings → Pages** in the GitHub repository. Set the [publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) to **Deploy from a branch**. Select `main` and `/(root)` and save. After deployment, visit `https://username.github.io/`.

## Publish an update

After editing, open **Preview**, then **Publish…**. Review the destination and changes before clicking **Publish to GitHub**. Each update uses the commit message `save`. If nothing changed, ScholarKit skips the commit.

Each deployment replaces the entire site in the dedicated repository. Keep the marker file and avoid adding files directly on GitHub. ScholarKit stops if it finds an unrelated site or multiple branches. Removing a file from the live site may leave a copy in Git history.

## Alternatives

To use an existing site or a custom domain, set `url` in [config/site.yaml](../../config/site.yaml) to the public URL without a trailing slash, such as `https://example.org`. Click **Export** and deploy only the contents of `publish/` to a static host. Admin and the standard build serve the domain root. Keep `url` free of path components. The project demo below uses a separate build for one specific subpath.

## Demo

The ScholarKit project site belongs to [k-onoue/scholar-kit](https://github.com/k-onoue/scholar-kit). Its target is `https://k-onoue.github.io/scholar-kit/`. Leave the personal site repository, its Pages settings and its files untouched. **Do not use Admin → Publish… for this demo.** That button targets a dedicated user site at the domain root.

### Review locally

From a fresh clone, run `npm ci`, then run the following commands from the project root.

```sh
npm run build:pages
npm run verify:pages
npm run test:pages
```

The last command uses Chrome to serve and test a local copy under `/scholar-kit/`. The build replaces only `dist/pages/`. It leaves the normal `publish/` export and [config/site.yaml](../../config/site.yaml) intact.

Check the current contents of [WebsiteCMS](../) before deploying. The build checks for the sample name, post and photo collection. Review the text and images themselves as well. The demo displays **Your Name**, a fictional bio, seven public background entries, three homepage photos and **An Autumn Walk by the River** with two photos. The footer links to the template author. The artifact also contains site assets, icons, the web manifest, a 404 page, a sitemap, robots.txt and license notices.

Drafts, source notes, plugin settings, CV-only fields and the PDF stay out of the Pages artifact. Analytics are disabled. The public source repository is visible separately from the rendered site. Keep personal information out of commits to this repository.

### Deploy after approval

1. Confirm that `origin` is `https://github.com/k-onoue/scholar-kit.git`. After approval, commit the reviewed source and [workflow](../../.github/workflows/demo-pages.yml) and push them to `main`. A push alone does not deploy the demo.
2. In [this project's Pages settings](https://github.com/k-onoue/scholar-kit/settings/pages), choose **GitHub Actions** under **Build and deployment → Source**. Leave the custom domain blank. The repository already includes the workflow.
3. Open **Actions → Deploy ScholarKit demo → Run workflow**, choose `main` and click **Run workflow**. The workflow checks the repository, branch and Pages URL. It builds from the selected commit, verifies the public files and uploads only the contents of `dist/pages/`.
4. After the deployment succeeds, open `https://k-onoue.github.io/scholar-kit/` and visit `https://k-onoue.github.io/scholar-kit/blog/20251018_riverside/` directly. Check the photos, **Back to Posts** and **Home**. Both links should stay under `/scholar-kit/`.

For subsequent releases, review and push the changes, then run the workflow again. If a destination check fails, check the project repository and its Pages source before retrying. Never switch to the personal site repository to resolve a demo deployment issue.

See GitHub's [Pages publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site), [Pages workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) and [manual runs](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow) guides.
