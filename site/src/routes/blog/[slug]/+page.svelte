<script lang="ts">
    import { base } from "$app/paths";
    import { formatDate } from "$lib/content/shared";

    import home from "$content/home.json";
    const hasPosts = home.sections.includes("posts");
    const backLink = base + (hasPosts ? "/#posts" : "/");
    export let data;
</script>

<svelte:head>
    <title>{data.title} - {home.name}</title>
</svelte:head>

<!-- Native fragment navigation respects the sticky header offset when returning home. -->
<article id="blog-post" lang={data.lang} data-sveltekit-reload>
    <div class="post-header">
        <a href={backLink} class="back-link"
            ><i class="fas fa-arrow-left"></i> Back to {hasPosts ? "Posts" : "Home"}</a
        >
        <h1 class="post-title">{data.title}</h1>
        <div class="post-meta">
            <p class="item-date">{formatDate(data.date)}</p>
            {#if data.wordCount}
                <p class="word-count">{data.wordCount} words</p>
            {/if}
            {#if data.tags && data.tags.length > 0}
                <div class="post-tags">
                    {#each data.tags as tag}
                        <a href={backLink} class="tag">{tag}</a>
                    {/each}
                </div>
            {/if}
        </div>
        {#if data.summary}
            <p class="post-summary">{data.summary}</p>
        {/if}
    </div>

    {#if data.headings && data.headings.length > 0}
        <!-- Inline TOC -->
        <nav class="table-of-contents">
            <h2 class="toc-title">Table of Contents</h2>
            <ul class="toc-list">
                {#each data.headings as heading}
                    <li class="toc-item toc-level-{heading.level}">
                        <a href="#{heading.id}">{@html heading.html}</a>
                    </li>
                {/each}
            </ul>
        </nav>
    {/if}

    <div class="post-content">
        <svelte:component this={data.content} />
    </div>
</article>
