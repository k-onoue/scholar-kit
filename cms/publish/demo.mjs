// Build the template's project Pages site locally. Never call the Admin Git publisher.
import { readSource, root } from '../sync/source.mjs';
import { join } from 'node:path';
import { exportSite } from '../sync/pipeline.mjs';
import { demoFolder, demoUrl } from '../sync/settings.mjs';

const state = readSource(join(root, 'WebsiteCMS'));
const posts = state.records.posts.filter(post => post.meta.published);
if (state.profile.web.name !== 'Your Name' ||
    posts.length !== 1 || posts[0].meta.slug !== '20251018_riverside' ||
    state.groups.photos.length !== 3 || state.groups.photos.some(name => !name.startsWith('sample-')) ||
    state.groups.publications.length || state.profile.web.links.length ||
    state.records.news.length || state.records.softwares.length) {
  throw Error('The demo requires the bundled sample profile, photos and post. Use Export for your own site.');
}

const result = await exportSite(state, { demo: true });
console.log(`Built ${result.files.length} files in ${demoFolder}/ for ${demoUrl}/`);
