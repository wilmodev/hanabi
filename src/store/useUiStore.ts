import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Anime } from "@/lib/anilist";

type UiState = {
  /** Anime shown in the "Más información" dialog, or null when closed. */
  selected: Anime | null;
  openInfo: (anime: Anime) => void;
  closeInfo: () => void;

  /** Saved anime (full objects so /mi-lista needs no extra request), persisted in localStorage. */
  myList: Anime[];
  liked: number[];
  toggleMyList: (anime: Anime) => void;
  toggleLiked: (id: number) => void;

  /** True once localStorage has been read on the client. */
  hydrated: boolean;
};

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      selected: null,
      openInfo: (anime) => set({ selected: anime }),
      closeInfo: () => set({ selected: null }),

      myList: [],
      liked: [],
      toggleMyList: (anime) =>
        set((s) => ({
          myList: s.myList.some((a) => a.id === anime.id)
            ? s.myList.filter((a) => a.id !== anime.id)
            : [anime, ...s.myList],
        })),
      toggleLiked: (id) =>
        set((s) => ({ liked: s.liked.includes(id) ? s.liked.filter((x) => x !== id) : [...s.liked, id] })),

      hydrated: false,
    }),
    {
      // v2: myList changed from ids to Anime objects; the old key is ignored.
      name: "hanabi-ui-v2",
      partialize: (s) => ({ myList: s.myList, liked: s.liked }),
      // Rehydrate on the client after mount to avoid SSR mismatches.
      skipHydration: true,
    },
  ),
);

export const isInList = (s: UiState, id: number) => s.myList.some((a) => a.id === id);
