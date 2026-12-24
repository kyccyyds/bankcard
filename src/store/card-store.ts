import { create } from "zustand";
import { Card, Bank, ViewMode, SortMode } from "@/types/card";

interface CardState {
  cards: Card[];
  banks: Bank[];
  filteredCards: Card[];
  viewMode: ViewMode;
  sortMode: SortMode;
  searchQuery: string;
  filterBank: string | null;
  filterType: string;
  filterNetwork: string;
  selectedCard: Card | null;
  isLightboxOpen: boolean;
  isLoading: boolean;

  setCatalog: (cards: Card[], banks: Bank[]) => void;
  setViewMode: (mode: ViewMode) => void;
  setSortMode: (mode: SortMode) => void;
  setSearchQuery: (query: string) => void;
  setFilterBank: (bank: string | null) => void;
  setFilterType: (type: string) => void;
  setFilterNetwork: (network: string) => void;
  resetFilters: () => void;
  openLightbox: (card: Card) => void;
  closeLightbox: () => void;
  setIsLoading: (loading: boolean) => void;
  applyFilters: () => void;
  getBankById: (bankId: string) => Bank | undefined;
}

export const useCardStore = create<CardState>((set, get) => ({
  cards: [],
  banks: [],
  filteredCards: [],
  viewMode: "banks",
  sortMode: "default",
  searchQuery: "",
  filterBank: null,
  filterType: "all",
  filterNetwork: "all",
  selectedCard: null,
  isLightboxOpen: false,
  isLoading: true,

  setCatalog: (cards, banks) => {
    const { filterBank, selectedCard } = get();
    const selection = selectedCard && cards.find(card => card.id === selectedCard.id);
    set({
      cards, banks,
      filterBank: banks.some(bank => bank.bankId === filterBank) ? filterBank : null,
      selectedCard: selection ?? null,
      isLightboxOpen: !!selection,
    });
    get().applyFilters();
  },

  setViewMode: (viewMode) => {
    set({ viewMode });
    get().applyFilters();
  },

  setSortMode: (sortMode) => {
    set({ sortMode });
    get().applyFilters();
  },

  setSearchQuery: (searchQuery) => {
    set({ searchQuery });
    get().applyFilters();
  },

  setFilterBank: (filterBank) => {
    set({ filterBank });
    get().applyFilters();
  },

  setFilterType: (filterType) => {
    set({ filterType });
    get().applyFilters();
  },

  setFilterNetwork: (filterNetwork) => {
    set({ filterNetwork });
    get().applyFilters();
  },

  resetFilters: () => {
    set({
      filterBank: null,
      filterType: "all",
      filterNetwork: "all",
      searchQuery: "",
      sortMode: "default",
    });
    get().applyFilters();
  },

  openLightbox: (card) => {
    set({ selectedCard: card, isLightboxOpen: true });
  },

  closeLightbox: () => {
    set({ selectedCard: null, isLightboxOpen: false });
  },

  setIsLoading: (isLoading) => set({ isLoading }),

  getBankById: (bankId) => {
    return get().banks.find((b) => b.bankId === bankId);
  },

  applyFilters: () => {
    const { cards, banks, filterBank, filterType, filterNetwork, searchQuery, sortMode } = get();

    let filtered = [...cards];

    // Apply bank filter
    if (filterBank !== null) {
      filtered = filtered.filter((card) => card.bankId === filterBank);
    }

    // Apply type filter
    if (filterType !== "all") {
      filtered = filtered.filter((card) => card.type === filterType);
    }

    // Apply network filter
    if (filterNetwork !== "all") {
      filtered = filtered.filter((card) =>
        card.network.split(" ").includes(filterNetwork)
      );
    }

    // Apply search query
    if (searchQuery.trim()) {
      const query = searchQuery.trim().toLowerCase();
      const matchingBanks = new Set(banks.filter(bank =>
        [bank.bankId, bank.name, bank.localName, bank.shortName].some(name => name.toLowerCase().includes(query))
      ).map(bank => bank.bankId));
      filtered = filtered.filter(
        (card) =>
          card.name.toLowerCase().includes(query) ||
          (card.nameEn && card.nameEn.toLowerCase().includes(query)) ||
          matchingBanks.has(card.bankId) ||
          card.code.toLowerCase().includes(query) ||
          card.note.toLowerCase().includes(query)
      );
    }

    // Apply sorting
    if (sortMode === "newest") {
      filtered.sort((a, b) => b.date.localeCompare(a.date));
    } else if (sortMode === "oldest") {
      filtered.sort((a, b) => a.date.localeCompare(b.date));
    } else if (sortMode === "name") {
      filtered.sort((a, b) => a.name.localeCompare(b.name, "zh-Hans"));
    } else if (sortMode === "type") {
      filtered.sort(
        (a, b) =>
          a.type.localeCompare(b.type) || a.name.localeCompare(b.name, "zh-Hans")
      );
    } else {
      // Default: sort by order field
      filtered.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    }

    set({ filteredCards: filtered });
  },
}));
