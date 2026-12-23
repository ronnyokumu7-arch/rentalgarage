"use client";

import { useEffect, useRef } from "react";

/**
 * Runs a list loader whenever it changes (its filters, search or tab changed).
 * Only the very first run is a full load with the loading state; later runs
 * swap the data in quietly, so typing in a search box or changing a filter
 * never blanks the list to a spinner.
 */
export function useLoadOnChange(load: (silent: boolean) => unknown) {
  const loadedOnce = useRef(false);
  useEffect(() => {
    void load(loadedOnce.current);
    loadedOnce.current = true;
  }, [load]);
}
