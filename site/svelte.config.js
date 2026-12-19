import { readFileSync } from 'node:fs';
import adapter from '@sveltejs/adapter-static';
import { mdsvex } from 'mdsvex';
import { basePath, siteLink } from '../cms/sync/settings.mjs';

import remarkMath from 'remark-math';
import rehypeKatexSvelte from 'rehype-katex-svelte';
import rehypeSlug from 'rehype-slug';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';

// Resolve Markdown links and article images without rewriting code examples or external URLs.
function prefixMarkdownLinks() {
	function visit(node) {
		if (node.type === 'element') {
			for (const key of ['href', 'src']) {
				if (typeof node.properties[key] === 'string') {
					node.properties[key] = siteLink(node.properties[key]);
				}
			}
		}
		node.children?.forEach(visit);
	}
	return visit;
}

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: [
		mdsvex({
			extensions: ['.md'],
			remarkPlugins: [remarkMath],
			rehypePlugins: [
				prefixMarkdownLinks,
				rehypeSlug,  // Must run before rehypeKatexSvelte to generate IDs from plain text
				rehypeKatexSvelte,
				[rehypeAutolinkHeadings, { behavior: 'wrap' }]
			]
		})
	],
	extensions: ['.svelte', '.md'],
	kit: {
		paths: { base: basePath, relative: false },
		prerender: {
			handleUnseenRoutes({ routes, message }) {
				// No published posts means there are no article URLs to prerender.
				const manifest = JSON.parse(readFileSync('content/website.lock.json', 'utf8'));
				if (routes.length !== 1 || routes[0] !== '/blog/[slug]' ||
					Object.keys(manifest).some(path => path.startsWith('site/content/posts/'))) {
					throw Error(message);
				}
			}
		},
		adapter: adapter({
			pages: '../publish',
			assets: '../publish',
			// GitHub Pages expects a 404.html for SPA fallback or just error page
			fallback: '404.html'
		}),
		alias: {
			$content: 'content'
		}
	}
};

export default config;
