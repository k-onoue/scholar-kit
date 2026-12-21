# Set up ScholarKit on a Mac

[Back to Admin](../Admin.md) · **Setup** · [Editing](guide.md) · [Publishing](publishing.md) · [Customize](customization.md) · [Options](options.md) · [Architecture](architecture.md) · [Development](development.md) · [Agent rules](agent-instructions.md)

You can preview a site on your Mac with just a name and a short bio. Initial setup requires an internet connection, but no GitHub account is needed for local previews.

## 1. Install the apps

- **[Obsidian for desktop](https://obsidian.md/download):** Download and move it to Applications. You can skip creating a vault on the welcome screen.
- **[Node.js](https://nodejs.org/) (LTS):** ScholarKit uses Node.js to build the site. Supported versions are **22.12+** (22.x) and **24+**.

## 2. Get a copy with Git

1. Open Terminal in the folder where you want to keep your project, paste the command below and press Return. If macOS asks you to install the developer tools for Git, follow the prompts and rerun the command.

   ```sh
   git clone https://github.com/k-onoue/scholar-kit.git
   ```

2. Open the new `scholar-kit` folder in Finder. Keep the `WebsiteCMS` folder in its original location and name.
3. Review the contents of [Setup.command](../../Setup.command). If you trust it, double-click it to install dependencies and the WebsiteCMS plugin inside the project.
4. When Terminal prints **Setup complete**, Finder selects the `WebsiteCMS` folder — this is the folder to open in Obsidian.

## 3. Open WebsiteCMS in Obsidian

1. Choose [Open folder as vault](https://help.obsidian.md/manage-vaults) and select [WebsiteCMS](../) (a vault is a folder Obsidian treats as a collection of notes). Confirm that `Admin.md` sits directly inside it.
2. Review the bundled plugin. If you trust it, allow [community plugins](https://help.obsidian.md/plugin-security) for this vault, then enable **WebsiteCMS** under **Settings → Community plugins**. This plugin runs preview and publishing commands on your computer.
3. Under **Settings → Core plugins**, confirm that **Bases** is enabled (it renders the posts table).
4. Open [Admin](../Admin.md) in Reading view, click **Profile**, enter your name and bio, and click **Save**. Open **Preview** and look for your name.

> [!NOTE]
> Next time, start directly from **Admin** in Obsidian. Before publishing, review the [background entries](guide.md#Background) and [sample photos and post](guide.md#Samples). Photos, posts and publications can all be left empty.

Admin also links directly to the [editing guide](guide.md) and [agent instructions](agent-instructions.md) inside the vault's `AGENTS/` folder.

## Troubleshooting

- **macOS blocks setup:** Verify where the files came from and review the script. To run the steps manually, type `cd ` in Terminal, drag the cloned project folder into the window, press Return, and run `npm ci && npm run setup`.
- **After updating Node.js or moving to another Mac:** Run `Setup.command` again and reopen Obsidian. Setup refreshes the plugin and libraries without overwriting your writing.
- **Buttons are missing:** Make sure you opened the folder containing `Admin.md`, switched to Reading view, and enabled **WebsiteCMS** in this vault.
- **Editing YAML or BibTeX:** Use **Profile.yaml** or **Publications** in Admin to edit plain text. External editors are optional.

## Platform support

Obsidian for desktop on **macOS** is recommended. Other desktop operating systems are untested. The WebsiteCMS plugin requires the desktop app.
