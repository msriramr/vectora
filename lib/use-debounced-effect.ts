"use client";

import { useEffect, useRef } from "react";

export function useDebouncedEffect(callback: () => void | Promise<void>, delay: number, deps: unknown[]) {
  const initial = useRef(true);

  useEffect(() => {
    if (initial.current) {
      initial.current = false;
      return;
    }

    const timer = setTimeout(() => {
      void callback();
    }, delay);

    return () => clearTimeout(timer);
  }, deps);
}
