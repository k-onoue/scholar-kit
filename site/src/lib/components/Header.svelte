<script>
    import { base } from "$app/paths";
    import { page } from "$app/stores";
    import { onMount, onDestroy } from "svelte";
    import { formatDate } from "$lib/content/shared";
    import FontSizeControl from "./FontSizeControl.svelte";

    import { clockOffsetHours } from "$content/generated/settings.json";
    import { career, sections } from "$content/generated/profile.json";
    import home from "$content/home.json";

    const background = sections.find((/** @type {string} */ key) => Object.hasOwn(career, key));
    const items = [
        { label: "News", hash: "#news" },
        ...(background ? [{ label: "Background", hash: "#" + background }] : []),
        { label: "Posts", hash: "#posts" },
        { label: "Publications", hash: "#publications" },
        { label: "Softwares", hash: "#softwares" },
    ];
    const navigation = [
        { label: "Home", hash: "" },
        ...sections.flatMap((/** @type {string} */ key) => items.filter(item => item.hash === "#" + key)),
    ];

    $: activeHash = $page.url.pathname.startsWith(base + "/blog/") ? "#posts" : $page.url.hash;

    let isMenuOpen = false;
    let isDarkMode = false;
    let clockDate = "";
    let clockTime = "";
    /** @type {ReturnType<typeof setInterval> | undefined} */
    let clockInterval;

    function updateClock() {
        const now = new Date();
        const localTime = new Date(now.getTime() + (clockOffsetHours ?? 0) * 60 * 60 * 1000);

        const hh = String(localTime.getUTCHours()).padStart(2, "0");
        const min = String(localTime.getUTCMinutes()).padStart(2, "0");

        clockDate = formatDate(localTime.toISOString());
        clockTime = `${hh}:${min}`;
    }

    function toggleMenu() {
        isMenuOpen = !isMenuOpen;
    }

    function closeMenu() {
        isMenuOpen = false;
    }

    function toggleTheme() {
        isDarkMode = !isDarkMode;
        const theme = isDarkMode ? "dark" : "light";
        document.documentElement.setAttribute("data-theme", theme);
        try {
            localStorage.setItem(base ? base + ":theme" : "theme", theme);
        } catch {
            // Keep the theme usable when storage is disabled.
        }
    }

    onMount(() => {
        isDarkMode = document.documentElement.dataset.theme === "dark";

        if (clockOffsetHours != null) {
            updateClock();
            clockInterval = setInterval(updateClock, 1000);
        }
    });

    onDestroy(() => {
        if (clockInterval) clearInterval(clockInterval);
    });
</script>

<header>
    <div class="container">
        <nav>
            <div class="header-identity">
                <a href="{base}/" class="logo" on:click={closeMenu}>{home.name}</a>
                <button
                    class="theme-toggle"
                    aria-label="Toggle dark mode"
                    aria-pressed={isDarkMode}
                    on:click={toggleTheme}
                >
                    {#if isDarkMode}
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                            <circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>
                        </svg>
                    {:else}
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                            <path d="M20.8 14.3A9.6 9.6 0 0 1 9.7 3.2a9 9 0 1 0 11.1 11.1Z"/>
                        </svg>
                    {/if}
                </button>
                {#if clockOffsetHours != null}
                <span class="header-clock"
                    ><span class="clock-date">{clockDate}</span>
                    <span class="clock-time">{clockTime}</span></span
                >
                {/if}
            </div>
            <FontSizeControl on:click={closeMenu} />
            {#if navigation.length > 1 || $page.url.pathname !== base + "/"}
            <button
                class="hamburger"
                aria-label="Toggle navigation"
                aria-expanded={isMenuOpen}
                aria-controls="site-navigation"
                on:click={toggleMenu}
            >
                <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 5h20M2 12h20M2 19h20"/></svg>
            </button>
            <ul id="site-navigation" class="nav-links" class:active={isMenuOpen} data-sveltekit-keepfocus>
                {#each navigation as link}
                    <li>
                        <a
                            href="{base}/{link.hash}"
                            aria-current={activeHash === link.hash ? "location" : undefined}
                            on:click={closeMenu}
                        >{link.label}</a>
                    </li>
                {/each}
            </ul>
            {/if}
        </nav>
    </div>
</header>
{#if isMenuOpen}
    <!-- svelte-ignore a11y-click-events-have-key-events -->
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <div class="menu-overlay" on:click={closeMenu}></div>
{/if}
