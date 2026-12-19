<script lang="ts">
    import { base } from "$app/paths";
    import {
        filterPostsByTag,
        getPostTags,
        getPublishedPosts,
        type PostModule,
    } from "$lib/content/posts";
    import { formatDate } from "$lib/content/shared";

    const postFiles = import.meta.glob<PostModule>("/content/posts/*.md", {
        eager: true,
    });

    const posts = getPublishedPosts(postFiles).filter(post => post.homepage === true);

    const allTags = getPostTags(posts);

    let selectedTag: string | null = null;

    $: filteredPosts = filterPostsByTag(posts, selectedTag);

    function toggleTag(tag: string) {
        selectedTag = selectedTag === tag ? null : tag;
    }
</script>

<section id="posts">
    <h2>Posts</h2>
    <div>
        {#if allTags.length > 0}
            <div class="tag-filters">
                <button
                    type="button"
                    class="tag-filter {selectedTag === null ? 'active' : ''}"
                    aria-pressed={selectedTag === null}
                    on:click={() => (selectedTag = null)}
                >
                    All
                </button>
                {#each allTags as tag}
                    <button
                        type="button"
                        class="tag-filter {selectedTag === tag ? 'active' : ''}"
                        aria-pressed={selectedTag === tag}
                        on:click={() => toggleTag(tag)}
                    >
                        {tag}
                    </button>
                {/each}
            </div>
        {/if}

        <ul class="item-list">
            {#each filteredPosts as post}
                <li>
                    <time class="item-date" datetime={post.date}>{formatDate(post.date)}</time>
                    <div>
                        <a href="{base}/blog/{post.slug}/" class="item-title">{post.pinned ? "📌 " : ""}{post.title}</a>
                    </div>
                </li>
            {/each}
        </ul>
    </div>
</section>
