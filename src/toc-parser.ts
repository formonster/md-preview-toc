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
export function parseToc(content: string): TocItem[] {
  // Remove fenced code blocks but preserve line count
  const cleaned = content.replace(/```[\s\S]*?```/g, (match) =>
    match.replace(/[^\n]/g, '')
  );
  // Remove HTML comments but preserve line count
  const noComments = cleaned.replace(/<!--[\s\S]*?-->/g, (match) =>
    match.replace(/[^\n]/g, '')
  );

  const lines = noComments.split('\n');
  const toc: TocItem[] = [];
  let headingCount = 0;
  let inCodeBlock = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;

    // Toggle code block state
    if (/^```/.test(line.trim())) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) {
      continue;
    }

    const match = line.match(/^(#{1,6})\s+(.+?)\s*$/);
    if (match && match[1] && match[2]) {
      const level = match[1].length;
      const text = match[2].replace(/\s+#+\s*$/, '').trim();
      headingCount++;
      toc.push({
        level,
        text,
        line: i,
        headingCount,
      });
    }
  }

  return toc;
}

/** Generate a unique numeric anchor ID for a heading. */
export function headingAnchorId(tocItem: TocItem): string {
  return `heading-${tocItem.headingCount}`;
}
