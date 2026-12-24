import { describe, it, expect } from "vitest";
import { sanitizeUrl, sanitizeString, sanitizeColor, sanitizeCssSize, parseId } from "./validation";

describe("sanitizeUrl", () => {
  it("allows https URLs", () => {
    expect(sanitizeUrl("https://example.com/img.png")).toBe("https://example.com/img.png");
  });

  it("allows http URLs", () => {
    expect(sanitizeUrl("http://localhost:3000/img.png")).toBe("http://localhost:3000/img.png");
  });

  it("allows relative paths", () => {
    expect(sanitizeUrl("/img/logo.png")).toBe("/img/logo.png");
  });

  it("rejects protocol-relative URLs", () => {
    expect(sanitizeUrl("//evil.com/img.png")).toBe("");
  });

  it("rejects path traversal", () => {
    expect(sanitizeUrl("/img/../etc/passwd")).toBe("");
  });

  it("rejects javascript: protocol", () => {
    expect(sanitizeUrl("javascript:alert(1)")).toBe("");
  });

  it("rejects non-string input", () => {
    expect(sanitizeUrl(null)).toBe("");
    expect(sanitizeUrl(undefined)).toBe("");
    expect(sanitizeUrl(123)).toBe("");
  });

  it("rejects empty string", () => {
    expect(sanitizeUrl("")).toBe("");
  });

  it("trims whitespace", () => {
    expect(sanitizeUrl("  https://example.com  ")).toBe("https://example.com");
  });
});

describe("sanitizeString", () => {
  it("strips HTML tags", () => {
    expect(sanitizeString("<b>bold</b>")).toBe("bold");
  });

  it("strips javascript: protocol", () => {
    expect(sanitizeString("javascript:alert(1)")).toBe("alert(1)");
  });

  it("enforces max length", () => {
    expect(sanitizeString("abcdefghij", 5)).toBe("abcde");
  });

  it("returns empty for non-string", () => {
    expect(sanitizeString(null)).toBe("");
    expect(sanitizeString(undefined)).toBe("");
    expect(sanitizeString(123)).toBe("");
  });

  it("trims whitespace", () => {
    expect(sanitizeString("  hello  ")).toBe("hello");
  });

  it("preserves normal text", () => {
    expect(sanitizeString("Normal text 123")).toBe("Normal text 123");
  });
});

describe("sanitizeColor", () => {
  it("accepts valid hex color", () => {
    expect(sanitizeColor("#ff0000")).toBe("#ff0000");
    expect(sanitizeColor("#ABCDEF")).toBe("#ABCDEF");
  });

  it("returns default for invalid format", () => {
    expect(sanitizeColor("red")).toBe("#666666");
    expect(sanitizeColor("#fff")).toBe("#666666");
    expect(sanitizeColor("rgb(0,0,0)")).toBe("#666666");
  });

  it("returns default for non-string", () => {
    expect(sanitizeColor(null)).toBe("#666666");
    expect(sanitizeColor(undefined)).toBe("#666666");
  });
});

describe("sanitizeCssSize", () => {
  it("accepts rem values", () => {
    expect(sanitizeCssSize("3.2rem")).toBe("3.2rem");
  });

  it("accepts px values", () => {
    expect(sanitizeCssSize("100px")).toBe("100px");
  });

  it("accepts em values", () => {
    expect(sanitizeCssSize("1.5em")).toBe("1.5em");
  });

  it("accepts percent values", () => {
    expect(sanitizeCssSize("50%")).toBe("50%");
  });

  it("returns fallback for invalid values", () => {
    expect(sanitizeCssSize("auto")).toBe("3.2rem");
    expect(sanitizeCssSize("10")).toBe("3.2rem");
    expect(sanitizeCssSize("10vw")).toBe("3.2rem");
  });

  it("uses custom fallback", () => {
    expect(sanitizeCssSize("bad", "10px")).toBe("10px");
  });
});

describe("parseId", () => {
  it("parses valid positive integer", () => {
    expect(parseId("42")).toBe(42);
    expect(parseId("1")).toBe(1);
  });

  it("rejects zero", () => {
    expect(parseId("0")).toBeNull();
  });

  it("rejects negative", () => {
    expect(parseId("-1")).toBeNull();
  });

  it("rejects non-numeric", () => {
    expect(parseId("abc")).toBeNull();
  });

  it("rejects float", () => {
    expect(parseId("1.5")).toBeNull();
  });

  it("rejects string with trailing chars", () => {
    expect(parseId("1abc")).toBeNull();
  });
});
