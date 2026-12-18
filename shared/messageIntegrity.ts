import type { MessageSegment } from './types';

/**
 * Lossless Unicode-safe sentence segmentation.
 *
 * CRITICAL INVARIANT:
 * `segmentOriginalMessage(msg).map(s => s.raw).join('') === msg` ALWAYS.
 * We NEVER rewrite, paraphrase, spell-correct, normalize, change punctuation,
 * change capitalization, strip emojis, or rearrange sentences.
 *
 * For visual display inside animated frames, we split on sentence boundaries
 * (`.`, `!`, `?`, Tamil/Indic danda `।`, newlines `\n`) while keeping every single
 * character (including trailing whitespace and line breaks) accounted for inside `raw`.
 */
export function segmentOriginalMessage(originalMessage: string): MessageSegment[] {
  if (originalMessage.length === 0) {
    return [];
  }

  // Split into contiguous slices at sentence terminators or paragraph/line breaks
  // while keeping delimiters and whitespace attached so concatenation === originalMessage.
  const boundaries: number[] = [0];
  const chars = Array.from(originalMessage); // Code-point safe iteration (preserves surrogate pairs / emojis / Tamil ZWJ)

  // Track UTF-16 code unit offset alongside code points
  let utf16Offset = 0;
  let charsSinceBreak = 0;

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const next = i + 1 < chars.length ? chars[i + 1] : '';
    const next2 = i + 2 < chars.length ? chars[i + 2] : '';
    utf16Offset += ch.length;
    charsSinceBreak++;

    // Newline break (keep \r\n together)
    if (ch === '\n') {
      if (charsSinceBreak > 1 || next === '\n') {
        boundaries.push(utf16Offset);
        charsSinceBreak = 0;
      }
      continue;
    }

    // Sentence punctuation followed by whitespace or end-of-line or emoji
    const isSentenceEnd = ch === '.' || ch === '!' || ch === '?' || ch === '।' || ch === '…';
    if (isSentenceEnd) {
      // Handle ellipses `...` or `!!` / `?!` as one unit
      if ((ch === '.' && next === '.') || ((ch === '!' || ch === '?') && (next === '!' || next === '?'))) {
        continue;
      }
      // Don't split inside numbers like 3.14 or abbreviations like Dr.
      if (ch === '.' && /\d/.test(next)) {
        continue;
      }
      // Look ahead to attach trailing closing quotes/parens/spaces on the same segment
      if (next === '' || /\s/.test(next) || next === '"' || next === "'" || next === ')' || next === '”' || next === '’') {
        // Let the following space/quote attach unless next is newline
        if (next === ' ' || next === '\t') {
          continue;
        }
        if (next !== '\n' && (next === '"' || next === "'" || next === ')' || next === '”' || next === '’') && (next2 === ' ' || next2 === '\n' || next2 === '')) {
          continue;
        }
        if (charsSinceBreak >= 2) {
          boundaries.push(utf16Offset);
          charsSinceBreak = 0;
        }
      }
      continue;
    }

    // If previous char was sentence terminator and current is space/tab, split right after space
    const prev = i > 0 ? chars[i - 1] : '';
    if ((ch === ' ' || ch === '\t') && (prev === '.' || prev === '!' || prev === '?' || prev === '।' || prev === '…' || prev === '"' || prev === '”' || prev === ')')) {
      // Check if an actual sentence terminator preceded
      const lookback = chars.slice(Math.max(0, i - 3), i).join('');
      if (/[.!?।…]["”’')\]]*$/.test(lookback) && charsSinceBreak >= 3) {
        boundaries.push(utf16Offset);
        charsSinceBreak = 0;
      }
    }
  }

  if (boundaries[boundaries.length - 1] !== originalMessage.length) {
    boundaries.push(originalMessage.length);
  }

  // Build initial slices
  const slices: Array<{ start: number; end: number; raw: string }> = [];
  for (let i = 0; i < boundaries.length - 1; i++) {
    const start = boundaries[i];
    const end = boundaries[i + 1];
    if (end > start) {
      slices.push({ start, end, raw: originalMessage.slice(start, end) });
    }
  }

  // Merge whitespace-only slices into the preceding slice so every segment has visible text
  const merged: Array<{ start: number; end: number; raw: string }> = [];
  for (const sl of slices) {
    if (sl.raw.trim().length === 0 && merged.length > 0) {
      const prev = merged[merged.length - 1];
      prev.end = sl.end;
      prev.raw += sl.raw;
    } else if (sl.raw.trim().length === 0 && merged.length === 0) {
      merged.push({ ...sl });
    } else {
      // If first merged item was whitespace-only, prepend it to this first visible slice
      if (merged.length === 1 && merged[0].raw.trim().length === 0) {
        merged[0].end = sl.end;
        merged[0].raw += sl.raw;
      } else {
        merged.push({ ...sl });
      }
    }
  }

  // Secondary gentle split ONLY if a single unbroken segment is very long (> 155 chars)
  // without breaking words or losing a single character!
  const finalSlices: Array<{ start: number; end: number; raw: string }> = [];
  for (const sl of merged) {
    if (Array.from(sl.raw).length <= 155) {
      finalSlices.push(sl);
      continue;
    }
    // Split on comma/semicolon/newline/space near target chunks while preserving exact slices
    let cursor = 0;
    const text = sl.raw;
    while (cursor < text.length) {
      const remaining = text.length - cursor;
      if (remaining <= 155) {
        finalSlices.push({
          start: sl.start + cursor,
          end: sl.end,
          raw: text.slice(cursor),
        });
        break;
      }
      // Find a clean comma, semicolon, or space between 70 and 155 chars
      let splitAt = -1;
      const windowEnd = Math.min(text.length, cursor + 155);
      for (let p = windowEnd; p >= cursor + 65; p--) {
        const c = text[p - 1];
        if (c === ',' || c === ';' || c === '—' || c === '–' || c === '\n') {
          splitAt = p;
          break;
        }
      }
      if (splitAt === -1) {
        for (let p = windowEnd; p >= cursor + 65; p--) {
          if (text[p - 1] === ' ') {
            splitAt = p;
            break;
          }
        }
      }
      if (splitAt === -1) {
        splitAt = windowEnd;
      }
      // Avoid splitting inside a UTF-16 surrogate pair
      if (splitAt < text.length) {
        const code = text.charCodeAt(splitAt);
        if (code >= 0xdc00 && code <= 0xdfff) {
          splitAt++;
        }
      }
      finalSlices.push({
        start: sl.start + cursor,
        end: sl.start + splitAt,
        raw: text.slice(cursor, splitAt),
      });
      cursor = splitAt;
    }
  }

  return finalSlices.map((sl, index) => ({
    index,
    raw: sl.raw,
    display: sl.raw, // Strictly identical to raw! Never rewritten, trimmed, or modified.
    startOffset: sl.start,
    endOffset: sl.end,
    weight: Math.max(1, Array.from(sl.raw.trim()).length),
  }));
}

/**
 * Verifies lossless preservation: concatenation of segments MUST match the original string identically.
 */
export function verifySegmentsLossless(originalMessage: string, segments: MessageSegment[]): boolean {
  const reconstructed = segments.map((s) => s.raw).join('');
  return reconstructed === originalMessage;
}
