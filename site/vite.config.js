import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

const contentDirectory = decodeURIComponent(new URL('./content', import.meta.url).pathname);

export default defineConfig({
	plugins: [sveltekit()],
	build: {
		license: { fileName: 'THIRD-PARTY-NOTICES.txt' }
	},
	server: {
		fs: {
			allow: [contentDirectory]
		}
	}
});
