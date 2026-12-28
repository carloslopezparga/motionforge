import { normalCdf, tCdf } from "./student";

/**
 * The fitted model of quant-vol-stack, November 2026: the tail index for each
 * minute left, copied from `tcal.nu` in its models/model.json.
 */
const NU = [
  3.06018, 3.62626, 3.84301, 3.93522, 4.00007, 4.07625, 4.134, 4.16676, 4.18995, 4.20391, 4.20884,
  4.22342, 4.22767, 4.2252,
];

/** Polymarket settles on the average of the last minute. */
const TWAP_S = 60;

export const MINUTES = { min: 1, max: NU.length };

export type Question = {
  /** How far the price is from the one to beat, in %. */
  edge: number;
  minutes: number;
  /** How much it usually moves in an hour (standard deviation), in %. */
  hourly: number;
};

export type Answer = {
  nu: number;
  /** Standard deviation of what is left to move, in %. */
  spread: number;
  /** Scale of the Student-t that has that deviation. */
  scale: number;
  up: number;
  /** What a normal curve with the same deviation would say. */
  upNormal: number;
};

/** The same sum as `p_up` in volstack/pricing.py. */
export const price = ({ edge, minutes, hourly }: Question): Answer => {
  const nu = NU[minutes - 1];
  // Averaging the last minute takes away two thirds of what it could move.
  const seconds = minutes * 60 - TWAP_S + TWAP_S / 3;
  const spread = hourly * Math.sqrt(seconds / 3600);
  const scale = spread * Math.sqrt((nu - 2) / nu);
  return { nu, spread, scale, up: tCdf(edge / scale, nu), upNormal: normalCdf(edge / spread) };
};
