<script lang="ts">
    import bioData from "$content/generated/profile.json";
    import images from "$content/generated/photos";
    import home from "$content/home.json";
    import newsData from "$content/news.json";
    import ImageCarousel from "$lib/components/ImageCarousel.svelte";
    import PostsSection from "$lib/components/PostsSection.svelte";
    import PublicationSection from "$lib/components/PublicationSection.svelte";
    import SoftwareSection from "$lib/components/SoftwareSection.svelte";
    import { getSortedNews } from "$lib/content/news";
    import { formatDate } from "$lib/content/shared";

    interface ProfileLink {
        id: string;
        label: string;
        url: string;
    }

    const sortedNews = getSortedNews(newsData);

    const sectionLabels: Record<string, string> = {
        experience: "Experience", education: "Education", awards: "Awards", grants: "Grants",
    };
    const career: Record<string, {
        period: string;
        title: string;
        organization: string;
        description: string[];
    }[]> = bioData.career;

    const profileLinks = bioData.links as ProfileLink[];
    const linkIcons: Record<string, string> = {
        github: "fab fa-github",
        google_scholar: "fas fa-graduation-cap",
        orcid: "fab fa-orcid",
        linkedin: "fab fa-linkedin",
    };
</script>

<svelte:head>
    <title>{home.name}</title>
</svelte:head>

<div class="home-sections" class:intro={bioData.sections.length === 1}>
    {#each bioData.sections as section}
        {#if section === "photos"}
            <ImageCarousel {images} />
        {:else if section === "about"}
            <section id="about">
                {#if bioData.sections.length === 1}
                    <h1>{home.name}</h1>
                {:else}
                    <h2>About</h2>
                {/if}
                <div class="about-copy">{@html bioData.about}</div>
            </section>

        {:else if section === "news"}
            <section id="news">
                <h2>News</h2>
                {#if sortedNews.length}
                    <ul class="item-list">
                        {#each sortedNews as item}
                            <li>
                                <span class="item-date">
                                    <time datetime={item.date}>{formatDate(item.date)}</time>
                                    {#if item.endDate}
                                        – <time datetime={item.endDate}>{formatDate(item.endDate)}</time>
                                    {/if}
                                </span>
                                <span class="item-content">{item.pinned ? "📌 " : ""}{item.content}</span>
                            </li>
                        {/each}
                    </ul>
                {:else}
                    <p>No news found.</p>
                {/if}
            </section>

        {:else if career[section]}
            <section id={section} class="career">
                <h2>{sectionLabels[section]}</h2>
                <ul class="item-list">
                    {#each career[section] as row}
                        <li>
                            <span class="item-date">{row.period}</span>
                            <div class="item-content">
                                <div class="item-title">{row.title}</div>
                                <div>{row.organization}</div>
                                {#each row.description as note}
                                    <p class="detail">{@html note}</p>
                                {/each}
                            </div>
                        </li>
                    {/each}
                </ul>
            </section>
        {:else if section === "posts"}
            <PostsSection />
        {:else if section === "publications"}
            <PublicationSection />
        {:else if section === "softwares"}
            <SoftwareSection />

        {:else if section === "links"}
            <section id="links-section">
                <h2>Links</h2>
                <div id="links-content" class="social-links">
                    {#each profileLinks as link (link.id)}
                        <a
                            href={link.url}
                            data-gc={`link:${link.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={link.label}
                            title={link.label}
                            class="btn-icon"
                        >
                            <i class={linkIcons[link.id] ?? "fas fa-link"} aria-hidden="true"></i>
                            {link.label}
                        </a>
                    {/each}
                </div>
            </section>
        {/if}
    {/each}
</div>

<style>
    .career .item-date {
        overflow-wrap: anywhere;
    }
    .career .detail {
        color: color-mix(in srgb, var(--text-color) 76%, var(--bg-color));
        font-size: var(--font-size-small);
        margin-top: 2px;
    }
    .career .detail :global(a) {
        text-decoration: underline;
        text-underline-offset: 0.15em;
    }
    .career .item-list li + li {
        margin-top: 6px;
    }

    /* Give the introduction room when it is the only published section. */
    .home-sections.intro #about {
        display: block;
        max-width: 680px;
        margin: clamp(36px, 14vh, 160px) auto;
        padding: 0;
        background: transparent;
        border: none;
        font-size: 1.2rem;
        line-height: 1.7;
    }
    .home-sections.intro #about::before {
        display: block;
        content: "";
        width: 42px;
        height: 5px;
        margin-bottom: 24px;
        background: var(--accent-color);
    }
    .home-sections.intro h1 {
        font-size: clamp(2.25rem, 6vw, 3.5rem);
        letter-spacing: -.035em;
        line-height: 1.15;
        margin: 0 0 24px;
        overflow-wrap: anywhere;
    }
</style>
