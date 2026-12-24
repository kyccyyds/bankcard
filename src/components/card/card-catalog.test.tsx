import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { CardCatalog } from "./card-catalog";
import { CardTimeline } from "./card-timeline";

const { state } = vi.hoisted(() => ({
  state: {
    banks: Array.from({ length: 6 }, (_, i) => ({ bankId: String(i), name: "Bank " + i })),
    filteredCards: [] as { id: number; bankId: string; date?: string }[],
  },
}));

vi.mock("@/store/card-store", () => ({ useCardStore: () => state }));
vi.mock("@/lib/i18n", () => ({ useI18n: () => ({ lang: "en", t: (key: string) => key }) }));
vi.mock("./card-item", () => ({ CardItem: () => <article /> }));

it("groups full dates and month-only dates under the same timeline month", () => {
  state.filteredCards = ["2026-01", "2026-01-31", "2025-12-01"].map((date, id) => ({ id, bankId: "1", date }));
  const html = renderToStaticMarkup(<CardTimeline />);
  expect(html.match(/2026-01/g)).toHaveLength(1);
  expect(html).toContain(">2025-12<");
  expect(html.match(/<article/g)).toHaveLength(3);
});

it.each([
  [1, 1, 1, 1],
  [1, 2, 1],
  [2, 2],
  [3, 1, 5, 2, 9, 1],
  [0, 6, 1, 8, 0, 2],
])("keeps each visible bank together in catalog order (%s cards first)", (...counts) => {
  state.filteredCards = counts.flatMap((n, bank) =>
    Array.from({ length: n }, (_, id) => ({ id, bankId: String(bank) }))
  ).reverse();
  const html = renderToStaticMarkup(<CardCatalog />);
  expect(html).toContain("lg:grid-cols-4");
  const sections = html.match(/<section\b.*?<\/section>/g) ?? [];
  expect(sections).toHaveLength(counts.filter(Boolean).length);
  counts.forEach((n, bank) => {
    if (!n) return;
    const section = sections.shift()!;
    expect(section).toContain(`aria-label="Bank ${bank}"`);
    expect(section.match(/<article/g)).toHaveLength(n);
    const openingTag = section.slice(0, section.indexOf(">"));
    expect(openingTag).toContain(n === 1 ? "col-span-1" : n === 2 ? "sm:col-span-2" : "col-span-full");
  });
});
