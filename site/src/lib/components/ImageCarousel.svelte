<script lang="ts">
    import { onMount } from "svelte";

    export let images: string[] = [];

    let imageQueue: number[] = [];
    let currentImageIndex = 0;
    let isHovering = false;
    let intervalId: ReturnType<typeof setInterval> | undefined;

    function shuffleArray(array: number[]): number[] {
        const shuffled = [...array];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    }

    function initializeQueue() {
        const indices = Array.from({ length: images.length }, (_, i) => i);
        imageQueue = shuffleArray(indices);
        currentImageIndex = imageQueue[0] ?? 0;
    }

    function getNextImage() {
        imageQueue.shift();

        if (imageQueue.length === 0) {
            const indices = Array.from({ length: images.length }, (_, i) => i);
            imageQueue = shuffleArray(indices);
        }

        currentImageIndex = imageQueue[0] ?? 0;
    }

    onMount(() => {
        if (images.length === 0) {
            return;
        }

        initializeQueue();

        intervalId = setInterval(() => {
            if (!isHovering) {
                getNextImage();
            }
        }, 5000);

        return () => {
            if (intervalId) {
                clearInterval(intervalId);
            }
        };
    });
</script>

{#if images.length > 0}
    <div
        class="carousel-wrapper"
        role="region"
        aria-label="Image carousel"
        onmouseenter={() => (isHovering = true)}
        onmouseleave={() => (isHovering = false)}
    >
        <div class="image-carousel">
            <img
                src={images[currentImageIndex]}
                alt="Carousel image {currentImageIndex + 1} of {images.length}"
                class="carousel-image"
            />
        </div>
    </div>
{/if}
