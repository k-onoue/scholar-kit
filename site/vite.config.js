import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

const contentDirectory = decodeURIComponent(new URL('./content', import.meta.url).pathname);

export default defineConfig({
	plugins: [sveltekit()],
	server: {
		fs: {
			allow: [contentDirectory]
		}
	}
});
