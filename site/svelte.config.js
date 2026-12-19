import { readFileSync } from 'node:fs';
import adapter from '@sveltejs/adapter-static';
import { mdsvex } from 'mdsvex';

import remarkMath from 'remark-math';
import rehypeKatexSvelte from 'rehype-katex-svelte';
import rehypeSlug from 'rehype-slug';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: [
		mdsvex({
			extensions: ['.md'],
			remarkPlugins: [remarkMath],
			rehypePlugins: [
				rehypeSlug,  // Must run before rehypeKatexSvelte to generate IDs from plain text
				rehypeKatexSvelte,
				[rehypeAutolinkHeadings, { behavior: 'wrap' }]
			]
		})
	],
	extensions: ['.svelte', '.md'],
	kit: {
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
