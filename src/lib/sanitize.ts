/**
 * Allowlist HTML sanitizer for diary bodies, letters and comments.
 *
 * Rich text arrives from a contenteditable editor, which means it is fully
 * attacker-controlled. Everything that is not explicitly safe is dropped: no
 * script/style/iframe/svg, no event handlers, no `javascript:` URLs, no inline
 * styles. The stored string is the sanitized one, so nothing downstream has to
 * re-trust it.
 */

const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "strike",
  "h2",
  "h3",
  "h4",
  "ul",
  "ol",
  "li",
  "blockquote",
  "a",
  "code",
  "pre",
  "span",
  "hr",
  "div",
]);

const VOID_TAGS = new Set(["br", "hr"]);

const TAG_ALIASES: Record<string, string> = { b: "strong", i: "em", strike: "s" };

const BLOCKED_CONTENT = /<(script|style|iframe|object|embed|form|input|textarea|link|meta|svg|math)[\s\S]*?<\/\1>/gi;

function safeHref(raw: string): string | null {
  const value = raw.trim().replace(/&amp;/g, "&");
  if (/^(https?:\/\/|mailto:)/i.test(value)) return value.replace(/"/g, "%22");
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  return null;
}

function parseAttributes(tag: string, raw: string): string {
  if (tag !== "a") return "";
  const href = /href\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(raw);
  if (!href) return "";
  const value = safeHref(href[2] ?? href[3] ?? href[4] ?? "");
  if (!value) return "";
  return ` href="${value}" rel="nofollow noopener noreferrer" target="_blank"`;
}

export function sanitizeHtml(input: string): string {
  if (!input) return "";
  let html = input.slice(0, 120_000).replace(BLOCKED_CONTENT, "").replace(/<!--[\s\S]*?-->/g, "");

  html = html.replace(/<\/?([a-zA-Z0-9-]+)((?:"[^"]*"|'[^']*'|[^>])*)>/g, (match, rawTag: string, rawAttrs: string) => {
    const tag = rawTag.toLowerCase();
    const alias = TAG_ALIASES[tag] ?? tag;
    if (!ALLOWED_TAGS.has(alias)) return "";
    if (match.startsWith("</")) return `</${alias}>`;
    if (VOID_TAGS.has(alias)) return `<${alias}>`;
    return `<${alias}${parseAttributes(alias, rawAttrs ?? "")}>`;
  });

  // Strip any attribute that survived inside a tag we kept (defence in depth).
  html = html.replace(/<([a-z0-9]+)((?:\s+[^>]*)?)>/gi, (_match, tag: string, attrs: string) => {
    if (tag.toLowerCase() !== "a") return `<${tag}>`;
    return `<${tag}${parseAttributes("a", attrs)}>`;
  });

  return html.trim();
}

export function htmlToPlainText(html: string): string {
  return html
    .replace(/<(br|\/p|\/div|\/li|\/h2|\/h3|\/h4|\/blockquote)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function countWords(plain: string): number {
  return plain.split(/\s+/).filter(Boolean).length;
}

/** Escapes user text that is rendered outside the rich-text pipeline. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Removes control characters and collapses whitespace for single-line fields. */
export function cleanText(value: string, maxLength = 500): string {
  return value
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}
