<script lang="ts">
    import entries from "$content/generated/references.json";
    import { categorizeEntries, renderPublication } from "$lib/content/publications";

    const categorized = categorizeEntries(entries);
    const groups = [
        {
            id: "journals",
            title: "Journal Articles",
            entries: categorized.journals,
        },
        {
            id: "international",
            title: "International Conferences",
            entries: categorized.international,
        },
        {
            id: "domestic",
            title: "Domestic Conferences",
            entries: categorized.domestic,
        },
        {
            id: "workshops",
            title: "Workshop / Academic Presentations",
            entries: categorized.workshops,
        },
        {
            id: "preprints",
            title: "Preprints / Under Review",
            entries: categorized.preprints,
        },
        {
            id: "other-publications",
            title: "Other Publications",
            entries: categorized.other,
        },
    ].filter((group) => group.entries.length > 0);
</script>

<section id="publications">
    <h2>Publications</h2>
    <div>
        {#each groups as group (group.id)}
            <section id={group.id}>
                <h3>{group.title}</h3>
                <ul class="item-list publication-list">
                    {#each group.entries as entry}
                        {@const pub = renderPublication(entry)}
                        <li id={entry.key}>
                            <span class="item-date">{pub.year}</span>
                            <div class="publication-content">
                                {#if pub.url}
                                    <a
                                        href={pub.url}
                                        data-gc={`paper:${entry.key}`}
                                        class="item-title"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >{pub.title}</a>
                                {:else}
                                    <span class="item-title">{pub.title}</span>
                                {/if}
                                <p class="item-content">
                                    {pub.author}.{#if pub.venue} <br />
                                        <em>{pub.venue}</em>.{/if}
                                </p>
                            </div>
                        </li>
                    {/each}
                </ul>
            </section>
        {:else}
            <p>No publications found.</p>
        {/each}
    </div>
</section>

<style>
    section section {
        margin-bottom: 16px;
    }

    section section:last-child {
        margin-bottom: 0;
    }

    h3 {
        font-size: 0.875rem;
    }
</style>
