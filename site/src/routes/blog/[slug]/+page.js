import { error } from '@sveltejs/kit';
import { countWords, extractHeadings } from '$lib/content/post-detail';
import { getPublishedPostEntries } from '$lib/content/posts';

export function entries() {
    const modules = /** @type {Record<string, import('$lib/content/posts').PostModule>} */ (
        import.meta.glob('/content/posts/*.md', { eager: true })
    );

    return getPublishedPostEntries(modules);
}

/** @type {import('./$types').PageLoad} */
export async function load({ params }) {
    const modules = import.meta.glob('/content/posts/*.md', {
        eager: false,
        query: '?raw',
        import: 'default'
    });
    const componentModules = import.meta.glob('/content/posts/*.md');
    const path = `/content/posts/${params.slug}.md`;

    if (path in modules && path in componentModules) {
        const rawContent = /** @type {string} */ (await modules[path]());
        const post = /** @type {{ default: any, metadata: Record<string, any> }} */ (
            await componentModules[path]()
        );

        if (post.metadata.published !== true) {
            throw error(404, 'Post not found');
        }

        const headings = extractHeadings(rawContent);
        const wordCount = countWords(rawContent);

        const { title, date, tags, summary, lang = 'en', ...rest } = post.metadata;
        return {
            content: post.default,
            headings,
            wordCount,
            title,
            date,
            tags,
            summary,
            lang,
            ...rest
        };
    }

    throw error(404, 'Post not found');
}
