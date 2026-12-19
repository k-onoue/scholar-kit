// Desktop plugin for the dedicated website vault.
const { Plugin, Modal, ItemView, MarkdownView, Component, Notice } = require('obsidian');
const { shell } = require('electron');
const { spawn } = require('node:child_process');
const { existsSync, lstatSync } = require('node:fs');
const { homedir } = require('node:os');
const { join, dirname, resolve, sep } = require('node:path');
const { pathToFileURL } = require('node:url');

const VIEW = 'website-tools-preview';
const ANALYTICS = 'website-tools-analytics';
const ADMIN = 'Admin.md';
const PROFILE = 'Profile.yaml';
const BIB = 'publications.bib';
const POSTS = 'Articles/';
const isPost = (path) => path?.startsWith(POSTS) && !path.includes('/images/') && path.endsWith('.md');
const imageTypes = new Map([
  ['image/png', 'png'], ['image/jpeg', 'jpg'], ['image/webp', 'webp'],
  ['image/gif', 'gif'], ['image/avif', 'avif'],
  ['image/heic', 'heic'], ['image/heif', 'heif'], ['image/jpg', 'jpg'],
  ['image/heic-sequence', 'heic'], ['image/heif-sequence', 'heif'],
  ['image/tiff', 'tiff'], ['image/svg+xml', 'svg'], ['image/bmp', 'bmp'], ['image/x-ms-bmp', 'bmp'],
]);
function imageExtension(file) {
  if (file.type && !file.type.startsWith('image/') && file.type !== 'application/octet-stream') return;
  const ext = file.name.match(/\.(avif|bmp|gif|heic|heif|jfif|jpe?g|png|svg|tiff?|webp)$/i)?.[1].toLowerCase();
  // Finder can supply an empty MIME type. A converted clipboard image can
  // instead have a different type from its original filename.
  return imageTypes.get(file.type) || ext;
}
const NODE = ['/opt/homebrew/bin/node', '/usr/local/bin/node', '/usr/bin/node'].find((path) =>
  existsSync(path),
);
const message = (e) => new Notice('WebsiteCMS · ' + e.message, 8500);

function button(el, label, action, cls = '') {
  const b = el.createEl('button', { text: label, cls, attr: { type: 'button' } });
  b.onclick = async () => {
    b.disabled = true;
    try {
      await action();
    } catch (error) {
      message(error);
    } finally {
      b.disabled = false;
    }
  };
  return b;
}

// Only handle external image files in a WebsiteCMS article.
function pasteImages(vault, event, editor, info) {
  const note = info.file;
  if (event.defaultPrevented || !isPost(note?.path)) return;
  const images = Array.from((event.clipboardData ?? event.dataTransfer)?.files ?? []);
  if (!images.length || !images.every(imageExtension)) return;
  const drop = event.type === 'drop' ? editor.posAtMouse?.(event) : null;
  if (event.type === 'drop' && !drop) return;
  event.preventDefault();
  return saveImages(vault, note, images, editor, info, drop).catch(message);
}

async function saveImages(vault, note, images, editor, info, drop) {
  const path = note.path;
  const owner = note.basename;
  const parent = note.parent.path;
  const start = drop ?? editor.getCursor('from'), end = drop ?? editor.getCursor('to');
  const before = editor.getValue();
  if (!owner || owner === '.' || owner === '..') throw Error('Give the article a file name first.');
  const dir = parent + '/images/' + owner;
  for (const folder of [parent + '/images', dir]) {
    const entry = lstatSync(join(vault.adapter.getBasePath(), folder), { throwIfNoEntry: false });
    if (!entry) await vault.createFolder(folder);
    else if (!entry.isDirectory()) throw Error('Check the image folder: ' + folder);
  }
  const links = [];
  const encoded = encodeURIComponent(owner).replaceAll('(', '%28').replaceAll(')', '%29');
  for (const image of images) {
    const stem = image.name.replace(/\.[^.]+$/, '').replace(/[^\w~-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 100) || 'image';
    const ext = imageExtension(image);
    let name = stem + '.' + ext;
    for (let i = 2; await vault.adapter.exists(dir + '/' + name); i++) name = stem + '-' + i + '.' + ext;
    await vault.createBinary(dir + '/' + name, await image.arrayBuffer());
    links.push('![](images/' + encoded + '/' + name + ')');
  }
  if (info.file?.path !== path || editor.getValue() !== before)
    throw Error('The article changed during paste. Images saved in ' + dir);
  editor.replaceRange(links.join('\n\n'), start, end);
}

// Obsidian does not have native HEIC/TIFF embeds. Render a temporary copy
// in memory and leave the original in the vault.
class ArticleImage extends Component {
  constructor(plugin, container, file) {
    super();
    this.plugin = plugin;
    this.container = container;
    this.file = file;
  }
  async loadFile() {
    const { file, container, plugin } = this;
    container.empty();
    const link = container.createEl('a', { text: file.name, href: plugin.app.vault.getResourcePath(file) });
    if (!file.path.startsWith(POSTS) || !file.path.includes('/images/')) return;
    try {
      const { data } = await plugin.call({ action: 'image', path: file.path });
      link.empty();
      const img = link.createEl('img', { attr: { src: 'data:image/webp;base64,' + data, alt: file.basename } });
      img.style.maxWidth = '100%';
    } catch {
      link.title = 'Preview unavailable. Open the original image.';
    }
  }
}

class NewDraft extends Modal {
  constructor(plugin) {
    super(plugin.app);
    this.plugin = plugin;
  }
  onOpen() {
    this.setTitle('New Draft');
    const form = this.contentEl.createEl('form', { cls: 'website-new' });
    const kind = form.createEl('select', { attr: { 'aria-label': 'Section' } });
    for (const [key, name] of [
      ['posts', 'Posts'],
      ['news', 'News'],
      ['softwares', 'Softwares'],
    ])
      kind.createEl('option', { text: name, value: key });
    const title = form.createEl('input', {
      attr: { type: 'text', maxlength: '400', required: '' },
    });
    const slug = form.createEl('input', {
      attr: {
        type: 'text',
        placeholder: 'Slug (optional, e.g. first-post)',
        'aria-label': 'Slug',
        pattern: '[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*',
      },
    });
    const explain = form.createEl('small');
    kind.onchange = () => {
      title.placeholder = {
        posts: 'Post title',
        news: 'News text',
        softwares: 'Software name',
      }[kind.value];
      title.setAttribute('aria-label', title.placeholder);
      slug.hidden = slug.disabled = kind.value !== 'posts';
      explain.textContent = slug.hidden
        ? 'New entries start as drafts in Profile.yaml → ' + (kind.value === 'news' ? 'news' : 'software') + '.'
        : 'The URL starts with the date. Leave the slug blank to generate it from the title.';
    };
    kind.onchange();
    const buttons = form.createDiv({ cls: 'website-actions' });
    button(buttons, 'Cancel', () => this.close());
    const submit = buttons.createEl('button', {
      text: 'Create Draft',
      cls: 'mod-cta',
      attr: { type: 'submit' },
    });
    form.onsubmit = async (event) => {
      event.preventDefault();
      if (submit.disabled) return;
      submit.disabled = true;
      try {
        await this.plugin.flush();
        const result = await this.plugin.call({
          action: 'draft',
          kind: kind.value,
          title: title.value.trim(),
          slug: slug.disabled ? '' : slug.value.trim(),
        });
        const { path } = result;
        if (path === PROFILE) {
          await this.plugin.writeNote(path, result);
          this.close();
          return await this.plugin.editSource(path);
        }
        const file = await this.app.vault.create(path, result.text);
        this.close();
        await this.app.workspace.getLeaf('tab').openFile(file, { state: { mode: 'source' } });
      } catch (error) {
        message(error);
      } finally {
        submit.disabled = false;
      }
    };
    title.focus();
  }
}

class EditProfile extends Modal {
  constructor(plugin, profile) {
    super(plugin.app);
    this.plugin = plugin;
    this.profile = profile;
  }
  onOpen() {
    const el = this.contentEl;
    this.setTitle('Profile');
    el.createEl('p', { text: 'Your name and bio appear on the homepage. Open Profile.yaml to edit your background and choose which entries to show.' });
    const form = el.createDiv({ cls: 'website-new' });
    const name = form.createEl('label', { text: 'Name' }).createEl('input', { attr: { type: 'text' } });
    const about = form.createEl('label', { text: 'About' }).createEl('textarea', { attr: { rows: '8' } });
    name.value = this.profile.name;
    about.value = this.profile.about;
    const actions = el.createDiv({ cls: 'website-actions' });
    button(actions, 'Cancel', () => this.close());
    button(actions, 'Save', async () => {
      const result = await this.plugin.call({
        action: 'edit-profile', name: name.value, about: about.value, revision: this.profile.revision,
      });
      await this.plugin.writeNote(PROFILE, result);
      this.close();
      new Notice('Profile saved.');
    }, 'mod-cta');
    name.focus();
    name.select();
  }
}

class EditSource extends Modal {
  constructor(plugin, path, previous) {
    super(plugin.app);
    Object.assign(this, { plugin, path, previous });
  }
  onOpen() {
    this.setTitle(this.path);
    const el = this.contentEl;
    el.createEl('p', { text: this.path === BIB
      ? 'All BibTeX entries will appear on the site.'
      : 'Background entries marked web: true appear on the homepage with their descriptions. For News and Softwares, set both published and homepage to true.' });
    const box = el.createEl('textarea', { cls: 'website-source', attr: { rows: '17', spellcheck: 'false' } });
    box.value = this.previous;
    const actions = el.createDiv({ cls: 'website-actions' });
    button(actions, 'Cancel', () => this.close());
    button(actions, 'Save', async () => {
      const { text } = await this.plugin.call({ action: 'validate', path: this.path, text: box.value });
      await this.plugin.writeNote(this.path, { previous: this.previous, text });
      this.close();
      new Notice(this.path + ' saved.');
    }, 'mod-cta');
  }
}

class ConnectPages extends Modal {
  constructor(plugin) {
    super(plugin.app);
    this.plugin = plugin;
  }
  onOpen() {
    this.setTitle('GitHub Pages');
    const el = this.contentEl;
    el.createEl('p', { text: 'Enter your GitHub username to set the destination. This step only saves the address on your computer.' });
    const input = el.createEl('input', { attr: { placeholder: 'GitHub username', maxlength: '39' } });
    const help = el.createEl('p');
    input.oninput = () => { help.textContent = 'Create an empty repository named ' + (input.value || 'username') + '.github.io for this site. See the publishing guide for setup instructions.'; };
    input.oninput();
    const actions = el.createDiv({ cls: 'website-actions' });
    button(actions, 'Cancel', () => this.close());
    button(actions, 'Save destination', async () => {
      if (!/^[a-z0-9-]+$/i.test(input.value.trim())) throw Error('Enter only your GitHub username.');
      const { url } = await this.plugin.call({ action: 'set-url', url: 'https://' + input.value.trim() + '.github.io' });
      this.close();
      new Notice('Destination set to ' + url + '. Click Publish… when you are ready to review the files.', 9000);
    }, 'mod-cta');
  }
}

class ExportReview extends Modal {
  constructor(plugin, plan, publish) {
    super(plugin.app);
    Object.assign(this, { plugin, plan, publish });
  }
  onOpen() {
    const { contentEl: el, plan: p } = this;
    this.setTitle(this.publish ? 'Confirm publication' : 'Export complete');
    el.createEl('p', { text: this.publish
      ? 'Publishing will replace the previous site at this destination with the files listed below.'
      : 'Exported to the local publish folder. Nothing was uploaded.' });
    if (this.publish) el.createEl('strong', { text: p.url });
    el.createEl('p', { text: `Posts (${p.posts.length}) · Photos (${p.photos}) · Publications (${p.papers})` });
    if (p.career?.length) {
      const rows = el.createEl('details');
      rows.open = this.publish;
      rows.createEl('summary', { text: `Public background entries (${p.career.length})` });
      for (const item of p.career) rows.createEl('div', { text: item });
    }
    for (const slug of p.posts) el.createEl('div', { text: '/blog/' + slug + '/' });
    if (p.originalImages.length) {
      el.createEl('p', { cls: 'mod-warning', text: 'These images could not be converted. The originals may include location data.' });
      for (const file of p.originalImages) el.createEl('div', { text: file });
    }
    const details = el.createEl('details');
    details.createEl('summary', { text: `Public files (${p.files.length})` });
    const list = details.createDiv({ cls: 'website-diff' });
    for (const file of p.files) list.createEl('code', { text: file });
    const actions = el.createDiv({ cls: 'website-actions' });
    button(actions, this.publish ? 'Cancel' : 'Close', () => this.close());
    button(actions, 'Open folder', () => this.plugin.openPath('publish'));
    if (this.publish) button(actions, 'Publish to GitHub', async () => {
      if (this.plugin.pushing) throw Error('Publishing is already in progress.');
      this.plugin.pushing = true;
      try {
        const result = await this.plugin.call({ action: 'push', url: p.url, digest: p.digest });
        this.close();
        new Notice(result, 10000);
      } finally { this.plugin.pushing = false; }
    }, 'mod-cta');
  }
}

class Analytics extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.site = '';
    this.sequence = 0;
  }
  getViewType() { return ANALYTICS; }
  getDisplayText() { return 'Analytics'; }
  getIcon() { return 'chart-no-axes-column'; }

  async onOpen() {
    this.contentEl.addClass('website-analytics');
    const bar = this.contentEl.createDiv({ cls: 'website-actions' });
    bar.createEl('strong', { text: 'Analytics' });
    this.range = bar.createEl('select', { attr: { 'aria-label': 'Date range' } });
    for (const days of [7, 30, 90])
      this.range.createEl('option', { text: 'Last ' + days + ' days', value: String(days) });
    this.range.value = '30';
    this.range.onchange = () => this.loadStats();
    this.refresh = button(bar, 'Refresh', () => this.loadStats());
    this.area = this.contentEl.createDiv({ attr: { 'aria-live': 'polite' } });
    await this.loadStats();
  }

  async loadStats(credentials = {}) {
    const seq = ++this.sequence;
    this.refresh.disabled = this.range.disabled = true;
    this.area.empty();
    this.area.createEl('p', { text: 'Loading analytics…' });
    try {
      const { site, data, configured } = await this.plugin.call({
        action: 'analytics', days: Number(this.range.value), ...credentials,
      });
      if (seq !== this.sequence) return;
      this.site = site;
      if (!data) return this.setup();
      this.area.empty();
      if (configured) this.area.createEl('p', {
        text: 'Connected. Use Publish… in Admin to deploy the site code and start counting.',
        cls: 'website-analytics-note',
      });
      const meta = this.area.createDiv({ cls: 'website-actions' });
      this.link(meta, site + '.goatcounter.com ↗', 'https://' + site + '.goatcounter.com/');
      const date = (iso) => new Date(iso).toLocaleDateString();
      meta.createEl('small', { text: date(data.start) + ' – ' + date(data.end) });
      button(meta, 'Settings', () => this.setup());
      const totals = this.area.createDiv({ cls: 'website-metrics' });
      ['Page visits', 'Paper clicks', 'Software clicks', 'Link clicks'].forEach((text, i) => {
        const item = totals.createDiv();
        item.createEl('small', { text });
        item.createEl('strong', { text: data.totals[i].toLocaleString() });
      });
      if (!data.totals.some(Boolean)) {
        this.area.createEl('p', { text: 'No visits or clicks recorded for this period.' });
        return;
      }
      for (const [name, list] of [
        ['Top posts', data.posts], ['Publications', data.papers], ['Softwares', data.software],
        ['Links', data.links], ['Referrers', data.sources], ['Countries', data.countries],
      ]) {
        if (!list.length) continue;
        const section = this.area.createEl('section');
        section.createEl('strong', { text: name });
        const max = Math.max(1, ...list.map((r) => r[1]));
        for (const [label, count] of list.slice(0, 8)) {
          const row = section.createDiv({ cls: 'website-ranking' });
          row.createSpan({ text: label, attr: { title: label } });
          row.createEl('b', { text: count.toLocaleString() });
          row.createDiv().style.width = (100 * count / max) + '%';
        }
      }
    } catch (err) {
      if (seq === this.sequence) this.setup(err.message, credentials.site);
    } finally {
      if (seq === this.sequence) this.refresh.disabled = this.range.disabled = false;
    }
  }

  link(el, text, href) {
    return el.createEl('a', { text, cls: 'external-link', attr: { href, target: '_blank', rel: 'noopener noreferrer' } });
  }

  setup(error = '', attempted = '') {
    this.area.empty();
    this.area.createEl('h3', { text: 'Connect GoatCounter' });
    if (error) this.area.createEl('p', { text: error, cls: 'mod-warning', attr: { role: 'alert' } });
    if (!this.site) {
      this.link(this.area, 'Create an account', 'https://www.goatcounter.com/signup');
      this.area.createEl('p', { text: 'Use your public site domain and verify your email.' });
    }
    const form = this.area.createEl('form', { cls: 'website-new' });
    const codeLabel = form.createEl('label', { text: 'Account name' });
    const code = codeLabel.createEl('input', { attr: {
      type: 'text', placeholder: 'Account name', maxlength: '50', required: '', autocomplete: 'off',
      'aria-label': 'GoatCounter account name',
    } });
    code.value = this.site || attempted;
    code.readOnly = !!this.site;
    const api = form.createDiv();
    code.oninput = () => {
      api.empty();
      const site = code.value.trim().toLowerCase();
      if (!/^[a-z0-9][a-z0-9-]{0,49}$/.test(site)) return;
      const url = 'https://' + site + '.goatcounter.com/';
      this.link(api, 'Open GoatCounter', url);
      api.createSpan({ text: ' · ' });
      this.link(api, 'Create API token', url + 'user/api');
    };
    code.oninput();
    form.createEl('small', { text: 'In GoatCounter, open your account → API. Select only “Read statistics” for this site.' });
    const token = form.createEl('label', { text: 'API token' }).createEl('input', { attr: {
      type: 'password', required: '', autocomplete: 'off', spellcheck: 'false',
      placeholder: 'Paste your token', 'aria-label': 'GoatCounter API token',
    } });
    form.createEl('small', { text: 'The token stays in this Mac’s login keychain. Only the account name goes into the website.' });
    const actions = form.createDiv({ cls: 'website-actions' });
    if (this.site) button(actions, 'Back', () => this.loadStats());
    actions.createEl('button', { text: 'Connect', cls: 'mod-cta', attr: { type: 'submit' } });
    form.onsubmit = (e) => {
      e.preventDefault();
      const secret = token.value.trim();
      token.value = '';
      if (secret) this.loadStats({ site: code.value.trim().toLowerCase(), token: secret });
    };
  }

  async onClose() {
    this.sequence++;
    this.contentEl.empty();
  }
}

class Preview extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.serial = 0;
  }
  getViewType() {
    return VIEW;
  }
  getDisplayText() {
    return 'WebsiteCMS Preview';
  }
  getIcon() {
    return 'panels-top-left';
  }
  async onOpen() {
    this.contentEl.addClass('website-preview');
    const bar = this.contentEl.createDiv({ cls: 'website-actions' });
    this.label = bar.createSpan({ text: 'Preview' });
    button(bar, 'Refresh', () => this.show(this.path));
    button(bar, 'Home', () => this.show());
    button(bar, 'Export', () => this.plugin.review());
    this.area = this.contentEl.createDiv({ cls: 'website-frame' });
    this.area.createEl('p', {
      text: 'Choose a preview to see your saved changes here.',
    });
  }
  stop() {
    this.serial++;
    if (this.child) {
      this.child.stdin.end();
      this.child = null;
    }
    this.area?.empty();
  }
  async show(path) {
    this.stop();
    this.path = path;
    const serial = this.serial;
    this.label.textContent = 'Preparing preview…';
    this.area.createEl('p', {
      text: path === '@cv' ? 'Rendering the CV on this Mac.' : 'Building the site on this Mac.',
    });
    try {
      await this.plugin.flush();
      if (serial !== this.serial) return;
      if (path === '@cv') {
        const { pages } = await this.plugin.call({ action: 'cv' });
        if (serial !== this.serial) return;
        this.area.empty();
        this.label.textContent = 'CV · Local';
        const list = this.area.createDiv({ cls: 'website-cv-pages' });
        pages.forEach((data, i) =>
          list.createEl('img', {
            attr: { src: 'data:image/png;base64,' + data, alt: 'CV ' + (i + 1) + ' / ' + pages.length },
          }),
        );
        return;
      }
      const result = await this.plugin.call(
        { action: 'preview', path },
        (child) => (this.child = child),
      );
      if (serial !== this.serial) return;
      const url = new URL(result.url);
      if (result.originalImages?.length)
        new Notice('Using original images (WebP conversion failed):\n' + result.originalImages.join('\n'), 9000);
      if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1')
        throw Error('Check the preview URL.');
      this.label.textContent = result.draft
        ? 'Draft · Local'
        : path
          ? 'Post · Local'
          : 'Home · Local';
      this.area.empty();
      const frame = this.area.createEl('iframe', {
        attr: {
          title: 'Local site preview',
          sandbox: 'allow-scripts allow-same-origin',
          referrerpolicy: 'no-referrer',
        },
      });
      frame.src = url.href;
    } catch (error) {
      if (serial !== this.serial) return;
      this.stop();
      this.label.textContent = 'Preview unavailable';
      this.area.createEl('p', { text: error.message });
    }
  }
  async onClose() {
    this.stop();
  }
}

module.exports = class WebsiteTools extends Plugin {
  async onload() {
    this.childrenRunning = new Set();
    this.project = dirname(this.app.vault.adapter.getBasePath());
    // Obsidian only resolves note links inside the vault. Keep repository links
    // portable in Markdown and resolve them locally when reading the guides.
    this.registerMarkdownPostProcessor((el, ctx) => {
      if (!ctx.sourcePath.startsWith('AGENTS/')) return;
      for (const link of el.querySelectorAll('a.internal-link')) {
        const ref = link.dataset.href || link.getAttribute('href');
        if (!ref?.startsWith('../') || !(ref.startsWith('../../') || ref.endsWith('/'))) continue;
        const target = resolve(this.project, 'WebsiteCMS', dirname(ctx.sourcePath), ref);
        if (!target.startsWith(this.project + sep) || !existsSync(target)) continue;
        const local = document.createElement('a');
        local.textContent = link.textContent;
        local.className = 'external-link';
        local.href = pathToFileURL(target).href;
        local.title = target;
        local.onclick = event => {
          event.preventDefault();
          if (target.endsWith('.pdf')) shell.openPath(target);
          else shell.showItemInFolder(target);
        };
        link.replaceWith(local);
      }
    });
    const runtime = join(this.app.vault.adapter.getBasePath(), '.obsidian/plugins/website-tools/runtime.json');
    this.node = (existsSync(runtime) && JSON.parse(require('node:fs').readFileSync(runtime, 'utf8')).node) || NODE;
    const openSearchConsole = async () => {
      const { url } = await this.call({ action: 'settings' });
      if (!url) throw Error('Set the public URL first.');
      await shell.openExternal('https://search.google.com/search-console/performance/search-analytics?resource_id=' +
        encodeURIComponent(url + '/'));
    };
    this.registerView(VIEW, (leaf) => new Preview(leaf, this));
    this.registerView(ANALYTICS, (leaf) => new Analytics(leaf, this));
    const command = (id, name, run) =>
      this.addCommand({ id, name, callback: () => Promise.resolve().then(run).catch(message) });
    command('start', 'Open Admin', () => this.start());
    command('profile', 'Edit Profile', () => this.editProfile());
    command('new', 'New Draft', () => new NewDraft(this).open());
    command('preview', 'Preview Post', () => {
      const path = this.app.workspace.getActiveFile()?.path;
      if (!isPost(path))
        throw Error('Open a note from Posts first.');
      return this.preview(path);
    });
    command('home', 'Preview Home', () => this.preview());
    command('export', 'Export', () => this.review());
    command('push', 'Publish…', () => this.review(true));
    command('cv', 'Preview CV', () => this.preview('@cv'));
    command('analytics', 'Analytics', () => this.analytics());
    command('search-console', 'Open Search Console', openSearchConsole);
    const adminBar = (block, label, render) => {
      this.registerMarkdownCodeBlockProcessor(block, (_, container, ctx) => {
        if (ctx.sourcePath !== ADMIN) return;
        render(container.createDiv({
          cls: 'website-actions website-tools',
          attr: { role: 'group', 'aria-label': label },
        }));
      });
    };
    adminBar('website-actions', 'Actions', (bar) => {
      button(bar, 'Profile', () => this.editProfile(), 'mod-cta');
      button(bar, '＋ New Draft', () => new NewDraft(this).open());
      button(bar, 'Preview', () => this.preview());
      button(bar, 'Export', () => this.review());
      button(bar, 'Publish…', () => this.review(true));
    });
    adminBar('website-files', 'Files', (bar) => {
      button(bar, 'Profile.yaml', () => this.editSource(PROFILE));
      button(bar, 'Publications', () => this.editSource(BIB));
      button(bar, 'Photos', () => this.openPath('WebsiteCMS/Photos'));
    });
    adminBar('website-extras', 'Tools', (bar) => {
      this.call({ action: 'settings' }).then((settings) => {
        if (settings.cv) {
          button(bar, 'Preview CV', () => this.preview('@cv'));
          button(bar, 'Save CV', async () => {
            await this.flush();
            await this.openPath(await this.call({ action: 'save-cv' }));
          });
        }
        if (settings.goatcounter) button(bar, 'GoatCounter', () => this.analytics());
        if (settings.url && settings.searchConsole) button(bar, 'Search Console ↗', openSearchConsole);
        if (settings.url) button(bar, 'Live site ↗', () => shell.openExternal(settings.url));
      }).catch(message);
    });
    this.addRibbonIcon('panels-top-left', 'WebsiteCMS · Admin', () => this.start().catch(message));
    this.status = this.addStatusBarItem();
    this.status.addClass('website-tools-status');
    this.registerEvent(this.app.workspace.on('active-leaf-change', () => this.updateStatus()));
    this.registerEvent(this.app.workspace.on('file-open', () => this.updateStatus()));
    for (const eventName of ['editor-paste', 'editor-drop'])
      this.registerEvent(this.app.workspace.on(eventName, (event, editor, info) =>
        pasteImages(this.app.vault, event, editor, info)));
    // The embed registry is optional and depends on the desktop app version.
    const registry = this.app.embedRegistry;
    if (registry?.isExtensionRegistered && registry.registerExtension && registry.unregisterExtension) {
      for (const ext of ['heic', 'heif', 'tif', 'tiff', 'jfif']) {
        if (registry.isExtensionRegistered(ext)) continue;
        registry.registerExtension(ext, (ctx, file) => new ArticleImage(this, ctx.containerEl, file));
        this.register(() => registry.unregisterExtension(ext));
      }
    }
    this.app.workspace.onLayoutReady(() => {
      this.updateStatus();
      if (!this.app.workspace.getActiveFile()) this.start().catch(message);
    });
  }
  updateStatus() {
    const path = this.app.workspace.getActiveFile()?.path;
    this.status.empty();
    this.status.toggle(!!path);
    if (!path) return;
    const article = isPost(path);
    button(this.status, 'WebsiteCMS', () => this.start());
    button(this.status, article ? 'Preview Post' : 'Preview Home', () =>
      this.preview(article ? path : undefined),
    );
    button(this.status, 'Export', () => this.review());
  }
  async start() {
    const ws = this.app.workspace;
    const opened = ws.getLeavesOfType('markdown').find((l) => l.view.file?.path === ADMIN);
    if (opened) await ws.revealLeaf(opened);
    else await ws.openLinkText(ADMIN, '', 'tab');
  }
  async flush() {
    for (const { view } of this.app.workspace.getLeavesOfType('plain-text-editor')) {
      if (view.file?.path === BIB) await view.save();
    }
    // Data Editor 1.1 buffers edits. Never build a stale draft after a failed save.
    for (const { view } of this.app.workspace.getLeavesOfType('data-editor')) {
      if (view.file?.path !== PROFILE) continue;
      const result = await view.prepareCurrentSessionForUnload?.();
      if (result?.kind !== 'saved')
        throw Error('Check and save ' + view.file.name + ' in Data Editor before continuing.');
    }
    for (const leaf of this.app.workspace.getLeavesOfType('markdown')) {
      const view = leaf.view;
      if (view instanceof MarkdownView && view.file) await view.save();
    }
  }
  async analytics() {
    const ws = this.app.workspace;
    const open = ws.getLeavesOfType(ANALYTICS)[0];
    if (open) {
      await ws.revealLeaf(open);
      return open.view.loadStats();
    }
    const leaf = ws.getLeaf('split', 'vertical');
    await leaf.setViewState({ type: ANALYTICS, active: true });
    await ws.revealLeaf(leaf);
  }
  async preview(path) {
    const ws = this.app.workspace;
    let leaf = ws.getLeavesOfType(VIEW)[0];
    if (!leaf) {
      leaf = ws.getLeaf('split', 'vertical');
      await leaf.setViewState({ type: VIEW, active: true });
    }
    await ws.revealLeaf(leaf);
    await leaf.view.show(path);
  }
  async openPath(path) {
    const error = await shell.openPath(join(this.project, path));
    if (error) throw Error(error);
  }
  async writeNote(path, { previous, text }) {
    if (path !== PROFILE && path !== BIB) throw Error('This editor cannot open that file.');
    const { vault } = this.app;
    const file = vault.getFileByPath(path);
    const update = current => {
      if (current !== previous) throw Error(path + ' has changed. Reopen the file before editing.');
      return text;
    };
    if (file) return vault.process(file, update);
    // A new vault may not index these extensions without an editor plugin.
    const { adapter } = vault;
    if (adapter.process) return adapter.process(path, update);
    await adapter.write(path, update(await adapter.read(path)));
  }
  async editProfile() {
    await this.flush();
    new EditProfile(this, await this.call({ action: 'profile' })).open();
  }
  async editSource(path) {
    await this.flush();
    const { vault, workspace } = this.app;
    let file = vault.getFileByPath(path);
    if (!file && path === BIB && !await vault.adapter.exists(path)) file = await vault.create(path, '');
    if (!file) {
      const source = await vault.adapter.read(path);
      return new EditSource(this, path, source).open();
    }
    const view = path === BIB ? 'plain-text-editor' : 'data-editor';
    if (this.app.viewRegistry?.getTypeByExtension?.(file.extension) === view) {
      const open = workspace.getLeavesOfType(view).find(l => l.view.file === file);
      if (open) return workspace.revealLeaf(open);
      return workspace.getLeaf('tab').openFile(file);
    }
    new EditSource(this, path, await vault.read(file)).open();
  }
  async review(publish = false) {
    await this.flush();
    if (publish) {
      const profile = await this.call({ action: 'profile' });
      if (profile.name === 'Your Name') throw Error('Change your name in Profile before publishing.');
      const { url } = await this.call({ action: 'settings' });
      if (!url) return new ConnectPages(this).open();
      if (!/^https:\/\/[a-z0-9-]+\.github\.io$/i.test(url))
        throw Error('Use Export to publish to a custom domain.');
    }
    const progress = new Notice('WebsiteCMS · Exporting…', 0);
    try {
      const report = await this.call({ action: 'export' });
      new ExportReview(this, report, publish).open();
    } finally { progress.hide(); }
  }
  call(request, keepAlive) {
    if (!this.node || !existsSync(this.node) || !existsSync(join(this.project, 'node_modules/yaml')) || !existsSync(join(this.project, 'cms/plugin/obsidian.mjs')))
      throw Error('Run Setup.command and open the WebsiteCMS folder as a vault.');
    return new Promise((resolve, reject) => {
      const child = spawn(this.node, ['cms/plugin/obsidian.mjs'], {
        cwd: this.project,
        env: {
          ...process.env,
          WEBSITE_SOURCE: this.app.vault.adapter.getBasePath(),
          PATH:
            '/opt/homebrew/bin:/usr/local/bin:/Library/TeX/texbin:' +
            join(homedir(), '.local/bin') +
            ':' +
            process.env.PATH,
        },
        stdio: ['pipe', 'pipe', 'pipe'],
      });
      this.childrenRunning.add(child);
      let buffer = '',
        err = '',
        done = false;
      keepAlive?.(child);
      const timer = setTimeout(() => {
        child.kill();
        reject(Error('The operation timed out.'));
      }, request.action === 'push' ? 420000 : 180000);
      child.once('error', reject);
      child.stdin.on('error', reject);
      child.stderr.setEncoding('utf8').on('data', (s) => (err = (err + s).slice(-1000)));
      child.stdout.setEncoding('utf8').on('data', (s) => {
        buffer += s;
        if (done || !buffer.includes('\n')) return;
        done = true;
        clearTimeout(timer);
        try {
          const response = JSON.parse(buffer.split('\n')[0]);
          if (response.error) throw Error(response.error);
          resolve(response.result);
        } catch (error) {
          child.kill();
          reject(error);
        }
      });
      child.once('close', () => {
        clearTimeout(timer);
        this.childrenRunning.delete(child);
        if (!done) reject(Error(err || 'The process exited without a result.'));
      });
      child.stdin.write(JSON.stringify(request) + '\n');
      if (!keepAlive) child.stdin.end();
    });
  }
  onunload() {
    this.app.workspace.detachLeavesOfType(VIEW);
    this.app.workspace.detachLeavesOfType(ANALYTICS);
    for (const child of this.childrenRunning) child.kill();
  }
};
