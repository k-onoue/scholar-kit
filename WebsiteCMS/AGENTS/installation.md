# Set up ScholarKit on a Mac

You can preview a site on your Mac with just a name and a short bio. The first setup needs an internet connection. You can try the preview without a GitHub account.

## 1. Install the apps

- Download [Obsidian for desktop](https://obsidian.md/download) and move it to Applications. You can skip creating a vault on the welcome screen.
- Install the LTS release of [Node.js](https://nodejs.org/). ScholarKit uses it to build the site. Supported versions are 22.12 or later in the 22.x series, and 24 or newer.

## 2. Get a copy with Git

1. Open Terminal in the folder where you want to keep your project. Copy the command below, paste it into Terminal and press Return. If macOS asks you to install the developer tools for Git, follow the prompts and run the command again.

   ```sh
   git clone https://github.com/k-onoue/scholar-kit.git
   ```

2. Open the new `scholar-kit` folder in Finder. Keep the `WebsiteCMS` folder in its original location with its original name.
3. Review the source and contents of [Setup.command](../../Setup.command). If you trust it, double-click the file. It installs the libraries and the WebsiteCMS plugin inside the project.
4. When you see **Setup complete**, Finder will select the `WebsiteCMS` folder. This is the folder to open in Obsidian.

## 3. Open WebsiteCMS in Obsidian

1. A vault is a folder that Obsidian treats as a collection of notes. Choose [Open folder as vault](https://help.obsidian.md/manage-vaults) and select [WebsiteCMS](../). You should see `Admin.md` directly inside it.
2. Review the bundled plugin. If you trust it, allow [community plugins](https://help.obsidian.md/plugin-security) for this vault. Turn on **WebsiteCMS** under **Settings → Community plugins**. The plugin runs preview and publishing commands on your computer.
3. Under **Settings → Core plugins**, make sure **Bases** is on. It displays the posts table.
4. Open [Admin](../Admin.md) in Reading view. Click **Profile**, enter your name and bio, then click **Save**. Open **Preview** and look for your name.

Next time, open Admin in Obsidian to start editing. Before publishing, check the [background entries](guide.md#Background) and [sample photos and post](guide.md#Samples). You can leave photos, posts and publications empty.

Admin links to the [editing guide](guide.md) and [agent instructions](agent-instructions.md) in the vault's `AGENTS/` folder.

## Troubleshooting

- **macOS blocks setup.** Check where the files came from and review the script. To run the steps manually, type `cd` followed by a space in Terminal, drag the cloned project folder into the window and press Return. Run `npm ci`, then `npm run setup`.
- **You updated Node.js or moved to another Mac.** Run `Setup.command` again and reopen Obsidian. Setup refreshes the plugin and libraries and preserves your writing.
- **Buttons are missing.** Check that you opened the folder containing `Admin.md`, switched to Reading view and enabled WebsiteCMS in this vault.
- **You need to edit YAML or BibTeX.** Use **Profile.yaml** or **Publications** in Admin to edit plain text. Additional editors are optional.

## Platform support

We recommend Obsidian for desktop on macOS. Other desktop operating systems are untested. The WebsiteCMS plugin requires the desktop app.
