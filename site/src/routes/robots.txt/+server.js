import { url } from '$content/generated/settings.json';

export const prerender = true;
export const trailingSlash = 'never';

export function GET() {
    return new Response(`# allow crawling everything by default
User-agent: *
Disallow:

${url ? 'Sitemap: ' + url + '/sitemap.xml' : ''}
`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
