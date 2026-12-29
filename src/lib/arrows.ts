const STEP: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/** Where a key leads to in a group of `count` options, from the one at `index`: as in the browser's own, it goes round. */
export const optionAfter = (key: string, index: number, count: number): number | null => {
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  const step = STEP[key];
  return step ? (index + step + count) % count : null;
};
