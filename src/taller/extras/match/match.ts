/**
 * Two teams keep the same invoices, each in its own place, and somebody has to
 * know whether they agree. Matching them one by one is a rule that can be tried
 * in a page; it is written here from scratch, with nothing of the company's.
 */

/** In whole euros. `null` is a gap: nobody has written it, which is not the same as zero. */
export type Amount = number | null;
export type Invoice = { id: number; team: Amount; finance: Amount };
export type Side = "team" | "finance";

export type Finding =
  | { is: "agree"; id: number; amount: number }
  | { is: "differ"; id: number; team: number; finance: number; by: number; swapped: boolean }
  | { is: "missing"; id: number; from: Side; amount: number }
  | { is: "gap"; id: number };

/** 3650 and 3560: the same digits, with two of them in each other's place. */
export function swapped(a: number, b: number): boolean {
  const [x, y] = [String(a), String(b)];
  if (x.length !== y.length) return false;
  const off = [...x].flatMap((digit, i) => (digit === y[i] ? [] : [i]));
  return off.length === 2 && x[off[0]] === y[off[1]] && x[off[1]] === y[off[0]];
}

export function look({ id, team, finance }: Invoice): Finding {
  if (team === null && finance === null) return { is: "gap", id };
  if (finance === null) return { is: "missing", id, from: "finance", amount: team as number };
  if (team === null) return { is: "missing", id, from: "team", amount: finance };
  if (team === finance) return { is: "agree", id, amount: team };
  return { is: "differ", id, team, finance, by: Math.abs(team - finance), swapped: swapped(team, finance) };
}

export function match(invoices: Invoice[]) {
  const findings = invoices.map(look);
  const sum = (side: Side) => invoices.reduce((total, invoice) => total + (invoice[side] ?? 0), 0);
  const totals = { team: sum("team"), finance: sum("finance") };
  return {
    findings,
    /** What somebody has to look at. */
    open: findings.filter((one) => one.is !== "agree"),
    totals,
    /** How far apart the two sums are: all that is seen when only the totals are compared. */
    apart: Math.abs(totals.team - totals.finance),
    /** What both sides take as good. */
    sure: findings.reduce((total, one) => total + (one.is === "agree" ? one.amount : 0), 0),
  };
}

const BASE: Invoice[] = [4200, 3650, 5100, 2800, 6400, 1900].map((amount, i) => ({
  id: 101 + i,
  team: amount,
  finance: amount,
}));
const but = (changes: Record<number, Amount>): Invoice[] =>
  BASE.map((one) => (one.id in changes ? { ...one, finance: changes[one.id] } : one));

/** Things that happen. The first one is where the page starts. */
export const CASES = {
  compensan: but({ 102: 3950, 104: 2500 }),
  bailadas: but({ 102: 3560 }),
  falta: but({ 106: null }),
  coinciden: BASE,
} satisfies Record<string, Invoice[]>;
export type CaseId = keyof typeof CASES;
