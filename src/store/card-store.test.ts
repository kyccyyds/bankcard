import { beforeEach, expect, it } from "vitest";
import type { Bank, Card } from "@/types/card";
import { useCardStore } from "./card-store";

const banks = [
  { bankId: "all", name: "River Bank", shortName: "RVB", localName: "河畔银行" },
  { bankId: "beta", name: "Other Bank", shortName: "OB", localName: "其他银行" },
] as Bank[];
const cards = banks.map(({ bankId }, id) => ({ id, bankId, name: "Card", code: "", note: "" })) as Card[];
const store = useCardStore.getState;

beforeEach(() => {
  useCardStore.setState(useCardStore.getInitialState());
  store().setCatalog(cards, banks);
});

it.each([" river ", "rvb", "河畔"])("finds cards by bank name or abbreviation (%s)", query => {
  store().setSearchQuery(query);
  expect(store().filteredCards).toEqual([cards[0]]);
});

it("distinguishes an actual bank called all and clears deleted selections on reload", () => {
  store().setFilterBank("all");
  expect(store().filteredCards).toEqual([cards[0]]);
  store().openLightbox(cards[0]);
  store().setCatalog([cards[1]], [banks[1]]);
  expect(store().filterBank).toBeNull();
  expect(store().filteredCards).toEqual([cards[1]]);
  expect(store().isLightboxOpen).toBe(false);
  expect(store().selectedCard).toBeNull();
});
