import GithubSlugger from "github-slugger";
import katex from "katex";

export interface Heading {
    level: number;
    text: string;
    html: string;
    id: string;
}

export function renderMathInText(text: string): string {
    return text.replace(/\$([^\$]+)\$/g, (match, math: string) => {
        try {
            return katex.renderToString(math, {
                throwOnError: false,
                displayMode: false,
            });
        } catch (error) {
            console.error("KaTeX rendering error:", error);
            return match;
        }
    });
}

export function extractHeadings(content: string): Heading[] {
    const headings: Heading[] = [];
    const slugger = new GithubSlugger();

    for (const line of content.split("\n")) {
        const match = line.match(/^(#{1,6})\s+(.+)$/);

        if (!match) {
            continue;
        }

        const level = match[1].length;
        const text = match[2].trim();
        const id = slugger.slug(text);
        const html = renderMathInText(text);

        headings.push({ level, text, html, id });
    }

    return headings;
}

export function countWords(content: string): number {
    const lines = content.split("\n");
    let contentStart = 0;

    if (lines[0] === "---") {
        for (let i = 1; i < lines.length; i++) {
            if (lines[i] === "---") {
                contentStart = i + 1;
                break;
            }
        }
    }

    const text = lines
        .slice(contentStart)
        .join(" ")
        .replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
        .trim();

    // Japanese captions and paragraphs do not separate words with spaces.
    if (/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u.test(text)) {
        const words = new Intl.Segmenter("ja", { granularity: "word" });
        return Array.from(words.segment(text)).filter(word => word.isWordLike).length;
    }
    return text ? text.split(/\s+/).length : 0;
}
