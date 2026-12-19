<script lang="ts">
    import { copyrightYear } from "$content/generated/settings.json";
    import home from "$content/home.json";
</script>

<footer>
    <div class="container">
        <p>&copy; {copyrightYear} {home.name}. All rights reserved.</p>
        <p class="credit">
            WebsiteCMS template by
            <a href="https://k-onoue.github.io/" target="_blank" rel="noopener noreferrer">Keisuke Onoue</a>
        </p>
    </div>
</footer>

<style>
    .container {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 4px 24px;
        overflow-wrap: anywhere;
    }

    .credit {
        color: color-mix(in srgb, var(--text-color) 70%, var(--bg-color));
    }

    .credit a {
        font-weight: 600;
        white-space: nowrap;
    }
</style>
