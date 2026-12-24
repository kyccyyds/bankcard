import { describe, it, expect } from "vitest";
import {
  createBankSchema,
  updateBankSchema,
  createCardSchema,
  updateCardSchema,
  paginationSchema,
  cardFilterSchema,
  authSchema,
  siteSettingsSchema,
  reorderSchema,
} from "./schemas";

describe("createBankSchema", () => {
  it("accepts valid bank data", () => {
    const result = createBankSchema.safeParse({
      bankId: "test-bank",
      shortName: "TB",
      name: "Test Bank",
    });
    expect(result.success).toBe(true);
  });

  it("rejects missing required fields", () => {
    const result = createBankSchema.safeParse({ bankId: "test" });
    expect(result.success).toBe(false);
  });

  it("rejects invalid bankId characters", () => {
    const result = createBankSchema.safeParse({
      bankId: "test bank!",
      shortName: "TB",
      name: "Test Bank",
    });
    expect(result.success).toBe(false);
  });

  it("applies defaults for optional fields", () => {
    const result = createBankSchema.safeParse({
      bankId: "test",
      shortName: "TB",
      name: "Test Bank",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.color).toBe("#666666");
      expect(result.data.logoHeight).toBe("3.2rem");
    }
  });
});

describe("updateBankSchema", () => {
  it("accepts partial updates", () => {
    const result = updateBankSchema.safeParse({ name: "New Name" });
    expect(result.success).toBe(true);
  });

  it("accepts empty object", () => {
    const result = updateBankSchema.safeParse({});
    expect(result.success).toBe(true);
  });
});

describe("createCardSchema", () => {
  it.each([{ cardLayout: "portrait180" }, { cardLayout: 90 }, { cardLayout: null },
    { date: "2025-13" }, { date: "2025-02-29" }, { network: "   " },
    { name: "  " }, { imageUrl: "" }, { imageUrlBack: "file:///invalid" }, { bankId: "bank id" }])(
    "rejects invalid data on both create and update: %j", input => {
      const valid = { name: "Card", bankId: "test", network: "visa", date: "2024-02", imageUrl: "/img/face.png" };
      expect(createCardSchema.safeParse({ ...valid, ...input }).success).toBe(false);
      expect(updateCardSchema.safeParse(input).success).toBe(false);
    }
  );

  it("accepts a full date and normalizes space-separated networks", () => {
    const parsed = updateCardSchema.parse({ date: "2024-02-29", network: "visa   visa unionpay" });
    expect(parsed.network).toBe("visa unionpay");
  });

  it("accepts valid card data", () => {
    const result = createCardSchema.safeParse({
      name: "Test Card",
      bankId: "test-bank",
      type: "debit",
      network: "unionpay",
      date: "2024-01",
      imageUrl: "/img/card.webp",
    });
    expect(result.success).toBe(true);
  });

  it("rejects invalid type", () => {
    const result = createCardSchema.safeParse({
      name: "Test Card",
      bankId: "test-bank",
      type: "invalid",
      network: "unionpay",
      date: "2024-01",
      imageUrl: "/img/card.webp",
    });
    expect(result.success).toBe(false);
  });

  it("defaults type to debit", () => {
    const result = createCardSchema.safeParse({
      name: "Test Card",
      bankId: "test-bank",
      network: "unionpay",
      date: "2024-01",
      imageUrl: "/img/card.webp",
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.type).toBe("debit");
  });
});

describe("paginationSchema", () => {
  it("applies defaults", () => {
    const result = paginationSchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(1);
      expect(result.data.limit).toBe(20);
    }
  });

  it("parses string numbers", () => {
    const result = paginationSchema.safeParse({ page: "3", limit: "50" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(3);
      expect(result.data.limit).toBe(50);
    }
  });

  it("rejects page < 1", () => {
    const result = paginationSchema.safeParse({ page: "0" });
    expect(result.success).toBe(false);
  });

  it("accepts large limit values", () => {
    const result = paginationSchema.safeParse({ limit: "5000" });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.limit).toBe(5000);
  });
});

describe("cardFilterSchema", () => {
  it("accepts empty filters", () => {
    const result = cardFilterSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it("rejects invalid sort value", () => {
    const result = cardFilterSchema.safeParse({ sort: "random" });
    expect(result.success).toBe(false);
  });
});

describe("authSchema", () => {
  it("accepts login action", () => {
    const result = authSchema.safeParse({ action: "login", password: "test1234" });
    expect(result.success).toBe(true);
  });

  it("accepts logout action", () => {
    const result = authSchema.safeParse({ action: "logout" });
    expect(result.success).toBe(true);
  });

  it("accepts change-password action", () => {
    const result = authSchema.safeParse({
      action: "change-password",
      currentPassword: "old12345",
      newPassword: "new123456",
    });
    expect(result.success).toBe(true);
  });

  it("rejects change-password with short new password", () => {
    const result = authSchema.safeParse({
      action: "change-password",
      currentPassword: "old12345",
      newPassword: "short",
    });
    expect(result.success).toBe(false);
  });

  it("accepts refresh action", () => {
    const result = authSchema.safeParse({ action: "refresh" });
    expect(result.success).toBe(true);
  });

  it("rejects unknown action", () => {
    const result = authSchema.safeParse({ action: "unknown" });
    expect(result.success).toBe(false);
  });
});

describe("siteSettingsSchema", () => {
  it("normalizes and deduplicates equivalent origins", () => {
    const data = siteSettingsSchema.parse({ allowedOrigins: ["https://Example.org:443/", "https://example.org"] });
    expect(data.allowedOrigins).toEqual(["https://example.org"]);
  });

  it.each(["https://example.org?x", "https://example.org#part", "https://user@example.org",
    "https://a%2Cb.example", "https://%2A.example"])(
    "rejects URL components outside the origin: %s", value => {
      expect(siteSettingsSchema.safeParse({ allowedOrigins: [value] }).success).toBe(false);
    }
  );
  it("accepts valid origins", () => {
    const result = siteSettingsSchema.safeParse({
      allowedOrigins: ["https://example.com", "http://localhost:3000"],
    });
    expect(result.success).toBe(true);
  });

  it("rejects origins with paths", () => {
    const result = siteSettingsSchema.safeParse({
      allowedOrigins: ["https://example.com/path"],
    });
    expect(result.success).toBe(false);
  });

  it("rejects non-http protocols", () => {
    const result = siteSettingsSchema.safeParse({
      allowedOrigins: ["ftp://example.com"],
    });
    expect(result.success).toBe(false);
  });
});

describe("reorderSchema", () => {
  it("rejects duplicate IDs", () => {
    expect(reorderSchema.safeParse({ orderedIds: [1, 2, 2] }).success).toBe(false);
  });
  it("accepts valid reorder data", () => {
    const result = reorderSchema.safeParse({ orderedIds: [1, 2, 3] });
    expect(result.success).toBe(true);
  });

  it("rejects empty array", () => {
    const result = reorderSchema.safeParse({ orderedIds: [] });
    expect(result.success).toBe(false);
  });

  it("rejects non-positive integers", () => {
    const result = reorderSchema.safeParse({ orderedIds: [0, -1] });
    expect(result.success).toBe(false);
  });

  it("accepts optional bankId", () => {
    const result = reorderSchema.safeParse({ orderedIds: [1, 2], bankId: "test" });
    expect(result.success).toBe(true);
  });
});
