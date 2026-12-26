export const RELEASE_NOTES_MAX_LINES = 12;

const SHA256_LINE = /^\s*sha256\s*[:：]\s*([0-9a-fA-F]{64})\s*$/i;
const MIRROR_LINE = /^\s*apk-mirror\s*[:：]\s*(\S+)\s*$/i;

export function extractSha256(notes: string): string | null {
  for (const line of notes.split('\n')) {
    const matched = SHA256_LINE.exec(line);
    if (matched !== null) return matched[1].toLowerCase();
  }
  return null;
}

export function extractApkMirrors(notes: string): string[] {
  const mirrors: string[] = [];
  for (const line of notes.split('\n')) {
    const matched = MIRROR_LINE.exec(line);
    if (matched === null) continue;
    let url: URL;
    try {
      url = new URL(matched[1]);
    } catch {
      continue;
    }
    if (url.protocol !== 'https:') continue;
    const normalized = url.toString();
    if (!mirrors.includes(normalized)) mirrors.push(normalized);
  }
  return mirrors;
}

export function toDisplayNotes(notes: string): string {
  const lines = notes
    .split('\n')
    .filter((line) => !SHA256_LINE.test(line) && !MIRROR_LINE.test(line))
    .map((line) => line.trimEnd());

  while (lines.length > 0 && lines[0].trim() === '') lines.shift();
  while (lines.length > 0 && lines[lines.length - 1].trim() === '') lines.pop();

  if (lines.length > RELEASE_NOTES_MAX_LINES) {
    return `${lines.slice(0, RELEASE_NOTES_MAX_LINES).join('\n')}\n…`;
  }
  return lines.join('\n') || '常规体验优化与问题修复';
}
