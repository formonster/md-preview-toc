export interface TocItem {
    level: number;
    text: string;
    line: number;
    headingCount: number;
}
/**
 * Parse headings from markdown content into a table of contents.
 * Supports ATX-style headings: # H1, ## H2, ..., ###### H6
 * Skips HTML comments and fenced code blocks.
 */
export declare function parseToc(content: string): TocItem[];
/** Generate a unique numeric anchor ID for a heading. */
export declare function headingAnchorId(tocItem: TocItem): string;
