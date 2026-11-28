/**
 * Deterministically normalizes raw passage or transcript text before hashing and evidence matching.
 * Steps:
 * 1. Unicode NFKC normalization
 * 2. Unify CRLF / CR line endings to LF (\n)
 * 3. Collapse runs of horizontal whitespace per line and trim line ends
 * 4. Collapse 3+ consecutive newlines into double newlines and trim outer whitespace
 */
export function normalizeSourceText(rawText: string): string {
  const nfkc = rawText.normalize('NFKC');
  const unifiedLineEndings = nfkc.replace(/\r\n?/g, '\n');

  const collapsedLines = unifiedLineEndings
    .split('\n')
    .map((line) => line.replace(/[ \t\f\v]+/g, ' ').trim())
    .join('\n');

  return collapsedLines.replace(/\n{3,}/g, '\n\n').trim();
}
