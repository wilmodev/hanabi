"use client";

import { useEffect } from "react";
import { useUiStore } from "@/store/useUiStore";

/** Loads "Mi lista" / "Me gusta" from localStorage after the first client render. */
export function StoreHydrator() {
  useEffect(() => {
    void Promise.resolve(useUiStore.persist.rehydrate()).then(() => useUiStore.setState({ hydrated: true }));
  }, []);
  return null;
}
