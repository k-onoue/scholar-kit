<script lang="ts">
    import { copyrightYear } from "$content/generated/settings.json";
    import home from "$content/home.json";
</script>

<footer>
    <div class="container">
        <p>
            &copy; {copyrightYear} {home.name},
            <span class="credit">Powered by <a href="https://github.com/k-onoue/scholar-kit" target="_blank" rel="noopener noreferrer">ScholarKit</a>,
                <span class="byline">a template by <a href="https://k-onoue.github.io/" target="_blank" rel="noopener noreferrer">Keisuke Onoue</a>.</span>
            </span>
        </p>
    </div>
</footer>

<style>
    p {
        overflow-wrap: anywhere;
    }

    .credit {
        color: color-mix(in srgb, var(--text-color) 70%, var(--bg-color));
    }

    .byline {
        display: inline-block;
    }

    a {
        font-weight: 600;
        white-space: nowrap;
    }
</style>
