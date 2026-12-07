import DOMPurify from "dompurify";

const ALLOWED_TAGS = [
  "h1",
  "h2",
  "h3",
  "p",
  "strong",
  "em",
  "blockquote",
  "ul",
  "ol",
  "li",
  "img",
  "a",
];

const ALLOWED_ATTR = ["src", "alt", "href"];

export function sanitizeEntryHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
  });
}

export function htmlToPlainText(html: string): string {
  if (!html) return "";
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Legacy entries stored plain text. Convert `\\n\\n` paragraph breaks to
 * `<p>` blocks — only when the string contains no `<` character (i.e. it
 * is genuinely plain text, not already HTML).
 */
export function normalizeAbout(about: string): string {
  if (!about || about.includes("<")) return about || "";
  return about
    .replace(/&/g, "&amp;")
    .split(/\n{2,}/)
    .map((block) => `<p>${block.trim().replace(/\n/g, "<br>")}</p>`)
    .join("");
}
