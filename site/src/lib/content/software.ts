import { sortByDateDesc } from "./shared";

export interface SoftwareItem {
    name: string;
    date: string;
    description: string;
    url: string;
    urlLabel?: string;
    repository?: string;
}

export function sortSoftwareByDate(items: readonly SoftwareItem[]) {
    return sortByDateDesc(items);
}
