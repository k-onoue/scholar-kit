import { url } from '$content/generated/settings.json';
import { getPublishedPosts } from '$lib/content/posts';

export const prerender = true;
export const trailingSlash = 'never';

export function GET() {
    const posts = getPublishedPosts(import.meta.glob('/content/posts/*.md', { eager: true }));
    const paths = ['/', ...posts.filter((post) => post.homepage === true)
        .map((post) => '/blog/' + encodeURIComponent(post.slug) + '/')];
    const urls = (url ? paths : []).map((path) => '  <url><loc>' + url + path + '</loc></url>');
    const xml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...urls,
        '</urlset>',
        '',
    ].join('\n');
    return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
