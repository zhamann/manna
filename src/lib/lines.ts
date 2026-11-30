const listMarker = /^(?:\d+[.)]|[-*•])\s+/

export function splitLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim().replace(listMarker, ""))
    .filter(Boolean)
}
