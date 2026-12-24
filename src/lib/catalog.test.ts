import { afterEach, expect, it, vi } from "vitest";
import { loadCatalog } from "./catalog";

afterEach(() => vi.unstubAllGlobals());

it("rejects mixed snapshots, orphaned cards, missing versions and invalid rows", async () => {
  const record = { id: 1, bankId: "a", name: "Test", updatedAt: "2026-01-01T00:00:00.000Z" };
  const bank = { ...record, shortName: "A", localName: "A", _count: { cards: 1 } };
  const card = { ...record, date: "2026-01", network: "visa", code: "", note: "" };
  const load = (cards: unknown[], banks: unknown[]) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(Response.json(cards)).mockResolvedValueOnce(Response.json(banks)));
    return loadCatalog(new AbortController().signal);
  };
  await expect(load([card], [bank])).resolves.toEqual({ cards: [card], banks: [bank] });
  await expect(load([], [bank])).rejects.toThrow("inconsistent");
  await expect(load([card], [])).rejects.toThrow("inconsistent");
  await expect(load([{ ...card, updatedAt: undefined }], [bank])).rejects.toThrow("Invalid");
  await expect(load([null], [bank])).rejects.toThrow("Invalid");
});

it("distinguishes an empty collection from missing or invalid responses", async () => {
  const fetch = vi.fn()
    .mockResolvedValueOnce(Response.json([])).mockResolvedValueOnce(Response.json([]))
    .mockResolvedValueOnce(new Response(null, { status: 503 })).mockResolvedValueOnce(Response.json([]))
    .mockResolvedValueOnce(Response.json([])).mockResolvedValueOnce(Response.json({}));
  vi.stubGlobal("fetch", fetch);
  const signal = new AbortController().signal;
  expect(await loadCatalog(signal)).toEqual({ cards: [], banks: [] });
  await expect(loadCatalog(signal)).rejects.toThrow("unavailable");
  await expect(loadCatalog(signal)).rejects.toThrow("Invalid");
  expect(fetch).toHaveBeenCalledWith("/api/cards", { signal });
  expect(fetch).toHaveBeenCalledWith("/api/banks", { signal });
});
