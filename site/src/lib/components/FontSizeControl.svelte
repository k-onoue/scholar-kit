<script lang="ts">
    import { base } from "$app/paths";
    import { onMount } from "svelte";

    const storageKey = base ? base + ":fontSize" : "fontSize";
    const defaultSize = 110;
    let size = defaultSize;
    let open = false;
    let control: HTMLDivElement;
    let trigger: HTMLButtonElement;

    onMount(() => {
        size = parseInt(document.documentElement.style.fontSize, 10) || defaultSize;
    });

    function setSize(value: number) {
        size = value;
        document.documentElement.style.fontSize = size === defaultSize ? "" : size + "%";
        try {
            if (size === defaultSize) localStorage.removeItem(storageKey);
            else localStorage.setItem(storageKey, String(size));
        } catch {
            // The size still applies to the current page.
        }
    }

    function closeOutside(event: Event) {
        if (open && !event.composedPath().includes(control)) open = false;
    }

    function handleKey(event: KeyboardEvent) {
        if (open && event.key === "Escape") {
            open = false;
            trigger.focus();
        }
    }
</script>

<svelte:window on:pointerdown={closeOutside} on:focusin={closeOutside} on:keydown={handleKey} />

<div class="font-size" bind:this={control}>
    <button
        type="button"
        class="trigger"
        bind:this={trigger}
        aria-label="Adjust font size"
        title="Adjust font size"
        aria-expanded={open}
        aria-controls="font-size-options"
        on:click
        on:click={() => (open = !open)}
    >Aa</button>
    <div id="font-size-options" role="group" aria-label="Font size" hidden={!open}>
        <button
            type="button"
            aria-label="Decrease font size"
            disabled={size <= 80}
            on:click={() => setSize(size - 10)}
        >A−</button>
        <button
            type="button"
            class="reset"
            title="Reset to {defaultSize}%"
            aria-label="Reset font size to {defaultSize}%"
            on:click={() => setSize(defaultSize)}
        >
            <span aria-live="polite">{size}%</span>
        </button>
        <button
            type="button"
            aria-label="Increase font size"
            disabled={size >= 150}
            on:click={() => setSize(size + 10)}
        >A+</button>
    </div>
</div>

<style>
    .font-size {
        position: relative;
        margin-left: auto;
        margin-right: 16px;
    }

    button {
        color: var(--text-color);
        font-weight: 600;
        background: transparent;
        border: 0;
        border-radius: 6px;
        cursor: pointer;
        width: 40px;
        height: 40px;
    }

    .trigger {
        width: 36px;
        height: 32px;
        font-size: 1.0625em;
        letter-spacing: -0.04em;
    }

    button:enabled:hover,
    .trigger[aria-expanded="true"] {
        background: var(--hover-bg);
    }

    button:disabled {
        cursor: default;
        opacity: 0.35;
    }

    #font-size-options {
        position: absolute;
        top: calc(100% + 18px);
        right: 0;
        padding: 4px;
        border-radius: 12px;
        border: var(--border-thin);
        background: var(--bg-color);
        box-shadow: 0 4px 14px rgb(0 0 0 / 10%);
    }

    #font-size-options:not([hidden]) {
        display: flex;
    }

    .reset {
        width: 60px;
        font-size: 0.875em;
        font-variant-numeric: tabular-nums;
        background: var(--hover-bg);
    }

    @media (max-width: 768px) {
        .font-size {
            margin-right: 4px;
        }

        .trigger {
            height: 40px;
        }

        #font-size-options {
            top: calc(100% + 25px);
        }
    }
</style>
