export interface BibEntry {
    type: string;
    key: string;
    title?: string;
    author?: string;
    year?: string;
    journal?: string;
    booktitle?: string;
    howpublished?: string;
    volume?: string;
    pages?: string;
    note?: string;
    doi?: string;
    url?: string;
    pdf?: string;
    keywords?: string;
    [key: string]: string | undefined;
}

export interface PublicationCategories {
    preprints: BibEntry[];
    journals: BibEntry[];
    international: BibEntry[];
    domestic: BibEntry[];
    workshops: BibEntry[];
    other: BibEntry[];
}

export interface RenderedPublication {
    title: string;
    author: string;
    year: string;
    venue: string;
    url?: string;
}

function getKeywords(entry: BibEntry) {
    return (entry.keywords || "")
        .toLowerCase()
        .split(",")
        .map((keyword) => keyword.trim());
}

export function categorizeEntries(entries: BibEntry[]): PublicationCategories {
    const categories: PublicationCategories = {
        preprints: [],
        journals: [],
        international: [],
        domestic: [],
        workshops: [],
        other: [],
    };

    for (const entry of entries) {
        const keywords = getKeywords(entry);

        if (
            keywords.includes("preprint") ||
            keywords.includes("preprints") ||
            keywords.includes("under-review")
        ) {
            categories.preprints.push(entry);
        } else if (keywords.includes("journal")) {
            categories.journals.push(entry);
        } else if (keywords.includes("international")) {
            categories.international.push(entry);
        } else if (keywords.includes("domestic")) {
            categories.domestic.push(entry);
        } else if (
            keywords.includes("workshop") ||
            keywords.includes("non-archival")
        ) {
            categories.workshops.push(entry);
        } else {
            categories.other.push(entry);
        }
    }

    for (const key of Object.keys(
        categories,
    ) as (keyof PublicationCategories)[]) {
        categories[key].sort(
            (a, b) => (Number(b.year) || 0) - (Number(a.year) || 0),
        );
    }

    return categories;
}

export function getPublicationUrl(
    entry: Pick<BibEntry, "url" | "doi" | "pdf">,
): string | undefined {
    const url = entry.url?.trim();
    if (url) return url;

    const doi = entry.doi?.trim();
    if (doi) return `https://doi.org/${doi}`;

    return entry.pdf?.trim() || undefined;
}

export function renderPublication(entry: BibEntry): RenderedPublication {
    const authors = entry.author
        ?.split(/\s+and\s+/)
        .map((author) => {
            const [familyName, ...givenNames] = author
                .split(",")
                .map((part) => part.trim());

            return givenNames.length > 0
                ? `${givenNames.join(" ")} ${familyName}`
                : familyName;
        })
        .join(", ");

    return {
        title: entry.title || "Untitled",
        author: authors || "Unknown Author",
        year: entry.year || "N/A",
        venue:
            entry.journal ||
            entry.booktitle ||
            entry.howpublished ||
            (getKeywords(entry).some((k) => ["preprints", "under-review"].includes(k))
                ? "Preprint" : ""),
        url: getPublicationUrl(entry),
    };
}
