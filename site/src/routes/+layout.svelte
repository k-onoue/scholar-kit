<script>
    import Header from '$lib/components/Header.svelte';
    import Footer from '$lib/components/Footer.svelte';
    import { afterNavigate } from '$app/navigation';
    import { pageVisit, linkClick } from '$lib/analytics';
    import 'katex/dist/katex.min.css';

    afterNavigate(({ from, to }) => {
        if (to?.route.id) pageVisit(to.url.pathname, from?.url.pathname);
    });
</script>

<svelte:window on:click={linkClick} on:auxclick={linkClick} />

<div id="content-wrapper">
    <Header />
    <main class="container">
        <slot />
    </main>
</div>
<Footer />
