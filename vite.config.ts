import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	server: {
		host: '0.0.0.0',
		allowedHosts: ['laptop']
	},
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			// adapter-static prerenders the whole site to plain files in `build/`,
			// so it can be published with the static "Deploy static content to Pages" workflow.
			// See https://svelte.dev/docs/kit/adapter-static for more information.
			adapter: adapter()
		})
	]
});
