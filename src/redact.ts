export interface RedactionResult {
  text: string;
  emails: number;
  phones: number;
  links: number;
  codes: number;
}

export function redact(text: string): RedactionResult {
  let emails = 0;
  let phones = 0;
  let links = 0;
  let codes = 0;
  let output = text.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, () => { emails += 1; return "[email]"; });
  output = output.replace(/https?:\/\/\S+/gi, () => { links += 1; return "[link]"; });
  output = output.replace(/(?:\+?1[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]\d{3}[\s.-]\d{4}\b/g, () => { phones += 1; return "[phone]"; });
  output = output.replace(/\b(?:code|token|pin)\s*[:#]?\s*[A-Z0-9-]{4,}\b/gi, () => { codes += 1; return "[code]"; });
  return { text: output, emails, phones, links, codes };
}

export function privateMarkers(text: string): { marker: string; kind: string }[] {
  const found: { marker: string; kind: string }[] = [];
  const add = (values: string[] | null, kind: string) => {
    for (const value of values ?? []) found.push({ marker: value, kind });
  };
  add(text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi), "email");
  add(text.match(/(?:\+?1[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]\d{3}[\s.-]\d{4}\b/g), "phone");
  add(text.match(/\$\s?\d[\d,]*(?:\.\d{2})?/g), "amount");
  add(text.match(/\b\d{4}-\d{2}-\d{2}\b/g), "date");
  add(text.match(/\b[A-Z]{2,}-[A-Z0-9-]{3,}\b/g), "code");
  add(text.match(/\b\d[\d,]*\s?(?:dollars|usd)\b/gi), "amount");
  const seen = new Set<string>();
  return found.filter((item) => {
    const key = item.kind + ":" + item.marker.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
