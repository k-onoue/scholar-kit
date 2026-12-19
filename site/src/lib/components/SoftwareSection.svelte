<script lang="ts">
    import softwareData from "$content/software.json";
    import {
        sortSoftwareByDate,
        type SoftwareItem,
    } from "$lib/content/software";

    const sortedSoftware = sortSoftwareByDate(softwareData as SoftwareItem[]);
</script>

<section id="softwares">
    <h2>Softwares</h2>

    {#if sortedSoftware.length}
        <ul class="item-list">
            {#each sortedSoftware as item}
                <li>
                    <time class="item-date" datetime={item.date}>{item.date.slice(0, 4)}</time>
                    <div>
                        <div class="software-heading">
                            <a href={item.url} data-gc={`package:${item.name}`} class="item-title" target="_blank" rel="noopener noreferrer">{item.name}</a>
                            <div class="software-links">
                                <a
                                    href={item.url}
                                    data-gc={`package:${item.name}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    class="btn-icon"
                                    aria-label={`${item.name}: ${item.urlLabel ?? "Package"}`}
                                    title={item.urlLabel ?? "Package"}
                                >
                                    <i class="fas fa-globe" aria-hidden="true"></i>
                                    {item.urlLabel ?? "Package"}
                                </a>
                                {#if item.repository}
                                    <a
                                        href={item.repository}
                                        data-gc={`repository:${item.name}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        class="btn-icon"
                                        aria-label={`${item.name}: Repository`}
                                        title="Repository"
                                    >
                                        <i class="fab fa-github" aria-hidden="true"></i>
                                        Repository
                                    </a>
                                {/if}
                            </div>
                        </div>
                        <p class="item-content">{item.description}</p>
                    </div>
                </li>
            {/each}
        </ul>
    {:else}
        <p>No software found.</p>
    {/if}
</section>

<style>
    .software-heading {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 8px;
        margin-bottom: 2px;
    }

    .software-heading .item-title {
        margin: 0;
    }

    .software-links {
        display: flex;
        flex-shrink: 0;
        gap: 4px;
    }

    .software-links .btn-icon {
        min-width: 24px;
        min-height: 24px;
        padding: 4px;
        font-size: var(--font-size-body);
    }
</style>
