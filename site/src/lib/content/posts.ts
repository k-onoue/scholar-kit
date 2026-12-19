import { sortWithLatestPinnedFirst } from "./shared";

export interface PostMetadata {
    title: string;
    date: string;
    summary: string;
    lang?: string;
    tags?: string[];
    pinned?: boolean;
    published?: boolean;
    homepage?: boolean;
}

export interface PostModule {
    metadata: PostMetadata;
}

export interface PostListItem extends PostMetadata {
    slug: string;
}

export function slugFromPostPath(path: string): string {
    return path.split("/").pop()?.replace(/\.md$/, "") ?? "";
}

export function isPublishedPost(metadata: Pick<PostMetadata, "published">) {
    return metadata.published === true;
}

export function getPublishedPosts(
    modules: Record<string, PostModule>,
): PostListItem[] {
    const posts = Object.entries(modules)
        .map(([path, module]) => ({
            slug: slugFromPostPath(path),
            ...module.metadata,
        }))
        .filter((post) => isPublishedPost(post));

    return sortWithLatestPinnedFirst(posts);
}

export function getPublishedPostEntries(
    modules: Record<string, PostModule>,
): Array<{ slug: string }> {
    return getPublishedPosts(modules).map((post) => ({ slug: post.slug }));
}

export function getPostTags(posts: readonly Pick<PostListItem, "tags">[]) {
    return Array.from(new Set(posts.flatMap((post) => post.tags || []))).sort();
}

export function filterPostsByTag<T extends Pick<PostListItem, "tags">>(
    posts: readonly T[],
    tag: string | null,
): T[] {
    return tag ? posts.filter((post) => post.tags?.includes(tag)) : [...posts];
}
