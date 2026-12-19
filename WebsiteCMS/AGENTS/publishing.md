# Publish your site

Start with **Export** to make a local copy of the public files. To use GitHub Pages, create a dedicated repository and use **Publish…** to send the site.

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

To use an existing site or a custom domain, set `url` in [config/site.yaml](../../config/site.yaml) to the public URL without a trailing slash, such as `https://example.org`. Click **Export** and deploy only the contents of `publish/` to a static host. ScholarKit expects the site at the domain root. Subpaths such as `/project/` are unsupported.
