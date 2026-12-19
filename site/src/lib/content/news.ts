import { sortWithLatestPinnedFirst } from "./shared";

export interface NewsItem {
    date: string;
    content: string;
    pinned?: boolean;
}

export function getSortedNews(items: readonly NewsItem[]) {
    const news = items.map(({ date, ...item }) => {
        const [start, end] = date.split("--").map((part) => part.trim());
        return { ...item, date: start, endDate: end };
    });

    return sortWithLatestPinnedFirst(news);
}
