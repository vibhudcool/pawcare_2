import { describe, expect, it } from "vitest";

import { htmlToPlainText, sanitizeHtml } from "@/lib/sanitize";

describe("diary HTML sanitisation", () => {
  it("keeps the formatting tags the editor produces", () => {
    const html = sanitizeHtml("<p>Hello <strong>you</strong> and <em>me</em></p><ul><li>one</li></ul>");
    expect(html).toContain("<strong>you</strong>");
    expect(html).toContain("<li>one</li>");
  });

  it("strips script tags and event handlers", () => {
    const html = sanitizeHtml('<p onclick="steal()">hi</p><script>alert(1)</script><img src=x onerror=alert(1)>');
    expect(html).not.toMatch(/script/i);
    expect(html).not.toMatch(/onclick/i);
    expect(html).not.toMatch(/onerror/i);
  });

  it("refuses javascript: links", () => {
    const html = sanitizeHtml('<a href="javascript:alert(1)">click</a>');
    expect(html).not.toMatch(/javascript:/i);
  });

  it("produces plain text without markup", () => {
    const plain = htmlToPlainText("<p>Rain all day.</p><p>Still good.</p>");
    expect(plain).not.toMatch(/[<>]/);
    expect(plain.replace(/\s+/g, " ").trim()).toBe("Rain all day. Still good.");
  });
});
