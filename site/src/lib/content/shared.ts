export interface DatedPinnedItem {
    date: string;
    pinned?: boolean;
}

function dateTime(item: DatedPinnedItem): number {
    const time = new Date(item.date).getTime();
    return Number.isNaN(time) ? 0 : time;
}

export function sortByDateDesc<T extends DatedPinnedItem>(
    items: readonly T[],
): T[] {
    return [...items].sort((a, b) => dateTime(b) - dateTime(a));
}

export function sortWithLatestPinnedFirst<T extends DatedPinnedItem>(
    items: readonly T[],
): T[] {
    const sorted = sortByDateDesc(items);
    const latestPinned = sorted.find((item) => item.pinned);

    if (!latestPinned) {
        return sorted;
    }

    return [latestPinned, ...sorted.filter((item) => item !== latestPinned)];
}

export function formatDate(dateString: string): string {
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return "Invalid Date";

    const year = String(date.getUTCFullYear()).padStart(4, "0");
    const month = String(date.getUTCMonth() + 1).padStart(2, "0");
    const day = String(date.getUTCDate()).padStart(2, "0");
    return `${year}/${month}/${day}`;
}
