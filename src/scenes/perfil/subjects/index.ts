import type { CardSubject } from "../subject";
import { coolEvolve } from "./CoolEvolve";
import { jobHunt } from "./JobHunt";
import { oleacarb } from "./Oleacarb";
import { portfolio } from "./Portfolio";
import { quant } from "./Quant";
import { signal } from "./Signal";

/** The 3D of each project card, by the id `npm run perfil` renders it under. */
export const SUBJECTS = {
  jobHunt,
  oleacarb,
  quant,
  portfolio,
  coolEvolve,
  signal,
} satisfies Record<string, CardSubject>;

export type SubjectId = keyof typeof SUBJECTS;
