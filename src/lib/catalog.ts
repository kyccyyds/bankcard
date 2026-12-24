import type { Bank, Card } from "@/types/card";

function validRecord(record: Bank | Card) {
  return Number.isInteger(record?.id) && typeof record.bankId === "string" &&
    typeof record.name === "string" && typeof record.updatedAt === "string" &&
    Number.isFinite(Date.parse(record.updatedAt));
}

// The two requests can straddle a create, delete or cross-bank move.
function consistentCatalog(cards: Card[], banks: Bank[]) {
  const counts = new Map<string, number>();
  const cardIds = new Set<number>();
  for (const bank of banks) {
    if (!validRecord(bank) || counts.has(bank.bankId) ||
        typeof bank.shortName !== "string" || typeof bank.localName !== "string") return false;
    counts.set(bank.bankId, 0);
  }
  for (const card of cards) {
    if (!validRecord(card) || cardIds.has(card.id) || !counts.has(card.bankId) ||
        typeof card.date !== "string" || typeof card.network !== "string" ||
        typeof card.code !== "string" || typeof card.note !== "string") return false;
    cardIds.add(card.id);
    counts.set(card.bankId, counts.get(card.bankId)! + 1);
  }
  return banks.every(bank => !bank._count || bank._count.cards === counts.get(bank.bankId));
}

export async function loadCatalog(signal: AbortSignal): Promise<{ cards: Card[]; banks: Bank[] }> {
  const [cardsRes, banksRes] = await Promise.all([
    fetch("/api/cards", { signal }),
    fetch("/api/banks", { signal }),
  ]);
  if (!cardsRes.ok || !banksRes.ok) throw new Error("Catalog unavailable");
  const [cards, banks] = await Promise.all([cardsRes.json(), banksRes.json()]);
  if (!Array.isArray(cards) || !Array.isArray(banks) || !consistentCatalog(cards, banks)) {
    throw new Error("Invalid or inconsistent catalog");
  }
  return { cards, banks };
}
