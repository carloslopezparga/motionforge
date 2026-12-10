import type { CardSubject } from "../subject";
import { coolCard } from "./CoolCard";
import { coolEvolve } from "./CoolEvolve";
import { jobHunt } from "./JobHunt";
import { motionLab } from "./MotionLab";
import { nowDegree, nowHonours, nowLearning, nowRole } from "./Now";
import { portfolio } from "./Portfolio";
import { quant } from "./Quant";
import { signal } from "./Signal";
import { stack } from "./Stack";

/** The 3D of each project card, by the id `npm run perfil` renders it under. */
export const SUBJECTS = {
  nowRole,
  nowDegree,
  nowLearning,
  nowHonours,
  jobHunt,
  quant,
  portfolio,
  coolEvolve,
  coolCard,
  signal,
  stack,
  motionLab,
} satisfies Record<string, CardSubject>;

export type SubjectId = keyof typeof SUBJECTS;
