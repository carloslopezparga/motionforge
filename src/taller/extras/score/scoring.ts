import rules from "./rules.json";

/**
 * The score of Job Hunt Copilot, in the browser. The algorithm is the one in `jobhunt/scoring.py`; the words, the
 * weights, the places and the made-up candidate come from its code (`scripts/web_data.py`), and `tests/score.test.ts`
 * checks this copy against postings that the Python has scored.
 */

export type PlaceId = "madrid" | "barcelona" | "berlin" | "zurich" | "london" | "newyork" | "none";
export type Workplace = "onsite" | "hybrid" | "remote";
export type Contract = "internship" | "full_time" | "unknown";
export type Sector = "ai_tech" | "quant_trading" | "investment_banking" | "consulting" | "fintech" | "retail";

export type Posting = {
  title: string;
  description: string;
  place: PlaceId;
  workplace: Workplace;
  contract: Contract;
  sector: Sector;
};

export const CRITERIA = ["role", "contract", "location", "skills", "sector", "dates", "remote"] as const;
export type Criterion = (typeof CRITERIA)[number];

/** Why a criterion gets what it gets. The page puts it into words. */
export type Reason =
  | { is: "role"; where: "title" | "description"; role: string }
  | { is: "no-role" }
  | { is: "contract"; what: "internship" | "full-time" | "new-grad" | "experience" | "mentions" | "looks-full" | "unclear" }
  | { is: "skills"; found: string[] }
  | { is: "sector"; fits: boolean }
  | { is: "location"; tier: string; level: string | null }
  | { is: "dates"; what: "none" | "past" | "outside" | "fits"; label: string; window: string }
  | { is: "remote"; what: "remote" | "no-window" | "on-site" | "needs-remote" };

export type Limit =
  | { to: number; is: "contract"; what: "full-time" | "new-grad" | "experience" | "no-sign" }
  | { to: number; is: "availability"; window: string; until: string }
  | { to: number; is: "language"; missing: string[] }
  | { to: number; is: "title"; word: string }
  | { to: number; is: "stale"; label: string }
  | { to: number; is: "visa" };

export type Result = {
  score: number;
  raw: number;
  multiplier: number;
  parts: Record<Criterion, { value: number; points: number; most: number; reason: Reason }>;
  limits: Limit[];
};

type Window = (typeof rules.candidate.windows)[number];
type Period = { start: string; end: string; label: string };

const { candidate, words, weights, limits: LIMITS, today: TODAY } = rules;
export const ENOUGH = rules.enough;

// ------------------------------------------------------------------ text

const fold = (text: string) => text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const escape = (text: string) => text.replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&");
const NOT_BEFORE = "(?<![\\p{L}\\p{N}_])";
const NOT_AFTER = "(?![\\p{L}\\p{N}_])";

const patterns = new Map<string, RegExp>();
/** A whole word, whatever its accents or capitals. */
const contains = (folded: string, term: string) => {
  let pattern = patterns.get(term);
  if (!pattern) {
    pattern = new RegExp(`${NOT_BEFORE}${escape(fold(term).trim())}${NOT_AFTER}`, "u");
    patterns.set(term, pattern);
  }
  return pattern.test(folded);
};
const find = (text: string, terms: readonly string[]) => {
  const folded = fold(text);
  return terms.filter((term) => contains(folded, term));
};
const looksLikeInternship = (text: string) => find(text, words.internship).length > 0;

const SUFFIXES = ["ings", "ing", "ers", "er", "ants", "ant", "ancy", "es", "s", "e"];
/** 'engineering', 'engineers' and 'engineer' share a root. */
const stem = (word: string): string => {
  const suffix = SUFFIXES.find((end) => word.length - end.length >= 4 && word.endsWith(end));
  return suffix ? stem(word.slice(0, -suffix.length)) : word;
};
const stems = (text: string) => (fold(text).match(/[a-z0-9+#]+/g) ?? []).map(stem);
const variants: Record<string, string[]> = words.variants;

const findRole = (text: string) => {
  const inText = ` ${stems(text).join(" ")} `;
  return candidate.roles.find((role) =>
    [role, ...(variants[fold(role).trim()] ?? [])].some((name) => inText.includes(` ${stems(name).join(" ")} `)),
  );
};

// ----------------------------------------------------------------- dates

const pad = (value: number) => String(value).padStart(2, "0");
const day = (year: number, month: number, date: number) => `${year}-${pad(month)}-${pad(date)}`;
const lastDay = (year: number, month: number) => day(year, month, new Date(Date.UTC(year, month, 0)).getUTCDate());
const days = ({ start, end }: Period) => (Date.parse(end) - Date.parse(start)) / 864e5;

const MONTHS: Record<string, number> = words.months;
const SEASONS = words.seasons as unknown as Record<string, [number, number]>;
const byLength = (names: string[]) => names.sort((a, b) => b.length - a.length).map(escape).join("|");
const SEASON = new RegExp(`\\b(${Object.keys(SEASONS).join("|")})\\s*(?:of\\s+|de\\s+|del\\s+)?(20\\d\\d)\\b`, "g");
const MONTH = new RegExp(`\\b(${byLength([...Object.keys(MONTHS), "may"])})\\.?\\s*(?:de\\s+|of\\s+)?(20\\d\\d)\\b`, "g");
const OFF_CYCLE = /\boff[\s-]?cycle\s*(?:internship\s*)?(?:\(?\s*)?(20\d\d)\b/g;
const SOON = /\b(asap|as soon as possible|immediate(ly)?|lo antes posible)\b/;
const BARE_YEAR = /\b(intern\w*|placement|graduate|class of)\D{0,20}(20\d\d)\b/g;

const periodsIn = (text: string): Period[] => {
  const folded = fold(text);
  const found: Period[] = [];
  for (const [, name, year] of folded.matchAll(SEASON)) {
    const [from, to] = SEASONS[name];
    found.push({ start: day(+year, from, 1), end: lastDay(+year, to), label: `${name} ${year}` });
  }
  for (const [, name, year] of folded.matchAll(MONTH)) {
    const month = name === "may" ? 5 : MONTHS[name];
    found.push({ start: day(+year, month, 1), end: lastDay(+year, month), label: `${name} ${year}` });
  }
  const whole = (year: string, label: string) => found.push({ start: `${year}-01-01`, end: `${year}-12-31`, label });
  for (const [, year] of folded.matchAll(OFF_CYCLE)) whole(year, `off-cycle ${year}`);
  if (SOON.test(folded)) {
    const end = new Date(Date.parse(TODAY) + 60 * 864e5).toISOString().slice(0, 10);
    found.push({ start: TODAY, end, label: "ASAP" });
  }
  if (found.length === 0) for (const [, , year] of folded.matchAll(BARE_YEAR)) whole(year, year);
  return found;
};

const overlaps = (window: Window, period: Period) => window.start <= period.end && period.start <= window.end;

const judgeDates = (posting: Posting) => {
  const { windows } = candidate;
  const none = { label: "", window: "" };
  const reason = (what: "none" | "past" | "outside" | "fits", more: Partial<typeof none> = {}): Reason => ({
    is: "dates",
    what,
    ...none,
    ...more,
  });
  const periods = periodsIn(`${posting.title}\n${posting.description}`);
  if (periods.length === 0) return { value: 0.5, reason: reason("none"), windows, stale: null };
  const current = periods.filter(({ end }) => end >= TODAY);
  if (current.length === 0) {
    const inTitle = periodsIn(posting.title);
    const stale = inTitle.length > 0 && inTitle.every(({ end }) => end < TODAY) ? inTitle[0].label : null;
    return { value: 0, reason: reason("past", { label: periods[0].label }), windows: [], stale };
  }
  const pairs = windows.flatMap((window) =>
    current.filter((period) => overlaps(window, period)).map((period) => ({ window, period })),
  );
  if (pairs.length === 0) {
    return { value: 0.1, reason: reason("outside", { label: current[0].label }), windows: [], stale: null };
  }
  // First a window that the way of working allows, then the most precise period.
  const awkward = ({ window }: (typeof pairs)[number]) => Number(window.remote_only && posting.workplace !== "remote");
  const [best] = [...pairs].sort((a, b) => awkward(a) - awkward(b) || days(a.period) - days(b.period));
  return {
    value: 1,
    reason: reason("fits", { label: best.period.label, window: best.window.label }),
    windows: windows.filter((window) => pairs.some((pair) => pair.window === window)),
    stale: null,
  };
};

// -------------------------------------------------------------- contract

const YEARS =
  /(\d{1,2})\s*\+?\s*(?:(?:-|to|a)\s*\d{1,2}\s*)?(?:years?|anos)\b[^.\n]{0,40}?(?:experience|experiencia)/g;
const yearsAsked = (text: string) => Math.max(0, ...[...fold(text).matchAll(YEARS)].map(([, years]) => Number(years)));

type ContractWhat = Extract<Reason, { is: "contract" }>["what"];
type ContractLimit = Extract<Limit, { is: "contract" }>["what"];

/** The candidate wants an internship: whatever is plainly something else has a limit too. */
const judgeContract = ({ title, description, contract }: Posting): [number, ContractWhat, ContractLimit | null] => {
  if (contract === "internship" || looksLikeInternship(title)) return [1, "internship", null];
  if (contract === "full_time") return [0, "full-time", "full-time"];
  const head = description.slice(0, 1500);
  if (find(title, words.newGrad).length > 0) return [0, "new-grad", "new-grad"];
  if (yearsAsked(description) >= 2) return [0.05, "experience", "experience"];
  if (looksLikeInternship(head)) return [0.5, "mentions", null];
  if (find(head, ["full-time", "full time", "permanent"]).length > 0) return [0.05, "looks-full", "no-sign"];
  return [0.2, "unclear", "no-sign"];
};

// ------------------------------------------------------------- languages

const LANGUAGE = new Map(Object.entries(words.languages).flatMap(([name, spellings]) => spellings.map((s) => [s, name])));
const ANY_LANGUAGE = `(${byLength([...LANGUAGE.keys()])})`;
const LEVEL =
  "(?:fluent|fluency|native|mother tongue|bilingual|proficient|proficiency|speaking|speaker|speakers|spoken|c1|c2|" +
  "fluido|fluida|nativo|nativa|avanzado|avanzada|bilingue|market|markets|language skills?|written and spoken|business level)";
const ASKED = [
  new RegExp(`(?<!\\w)${ANY_LANGUAGE}\\W+(?:\\w+\\W+){0,1}${LEVEL}(?!\\w)`, "g"),
  new RegExp(`(?<!\\w)${ANY_LANGUAGE}[\\s-]+(?:speaking|speaker|speakers|hablante)`, "g"),
];
const TRIGGER =
  /(?<!\w)(?:fluent|fluency|native|proficient|proficiency|bilingual|mother tongue|command|knowledge|fluidez|dominio|nivel \w+)(?!\w)(?=(.{0,60}))/g;
const SOFTENED =
  /\b(plus|bonus|nice to have|nice-to-have|advantage|desirable|preferred|valued|an asset|ideally|ventaja|valorable|valorar|valorara|se valora|deseable|optional|opcional|not required|no es necesario)\b/;
const SENTENCES = /[.\n;•!?]+|\s-\s|\s\*\s/;
const FILLER = new Set(words.filler);

const languagesAsked = (text: string) => {
  const found = new Set<string>();
  for (const sentence of fold(text).split(SENTENCES)) {
    if (!sentence.trim() || SOFTENED.test(sentence)) continue;
    for (const pattern of ASKED) for (const [, name] of sentence.matchAll(pattern)) found.add(LANGUAGE.get(name)!);
    for (const [, after] of sentence.matchAll(TRIGGER)) {
      for (const word of after.match(/[a-z]+/g) ?? []) {
        const language = LANGUAGE.get(word);
        if (language) found.add(language);
        else if (!FILLER.has(word)) break;
      }
    }
  }
  return [...found];
};

// ----------------------------------------------------------------- score

/** To the nearest whole number; a half goes to the even one, as in Python. */
const round = (value: number) => {
  const low = Math.floor(value);
  const rest = value - low;
  return rest === 0.5 ? low + (low % 2) : Math.round(value);
};

export const scorePosting = (posting: Posting): Result => {
  const { title, description, workplace } = posting;
  const text = `${title}\n${description}`;

  const [contract, contractWhat, contractLimit] = judgeContract(posting);
  const inTitle = findRole(title);
  const inText = inTitle ? undefined : findRole(description);
  const sector = candidate.sectors.includes(posting.sector);
  const place = rules.places[`${posting.place}/${workplace}`];
  const remoteOk = place.remote || (workplace === "remote" && place.tier !== "visa");
  const dates = judgeDates(posting);
  const skills = find(text, candidate.skills);

  let remote: [number, Extract<Reason, { is: "remote" }>["what"]];
  if (remoteOk) remote = [1, "remote"];
  else if (dates.windows.length === 0) remote = [0, "no-window"];
  else if (dates.windows.some((window) => !window.remote_only)) remote = [1, "on-site"];
  else remote = [{ onsite: 0, hybrid: 0.2, remote: 0.3 }[workplace], "needs-remote"];

  const values: Record<Criterion, [number, Reason]> = {
    contract: [contract, { is: "contract", what: contractWhat }],
    role: inTitle
      ? [1, { is: "role", where: "title", role: inTitle }]
      : inText
        ? [0.4, { is: "role", where: "description", role: inText }]
        : [0, { is: "no-role" }],
    sector: [sector ? 1 : 0, { is: "sector", fits: sector }],
    dates: [dates.value, dates.reason],
    remote: [remote[0], { is: "remote", what: remote[1] }],
    skills: [Math.min(1, skills.length / rules.fullSkills), { is: "skills", found: skills }],
    location: [place.value, { is: "location", tier: place.tier, level: place.level }],
  };

  const total = Object.values(weights).reduce((sum, weight) => sum + weight, 0);
  const names = Object.keys(values) as Criterion[];
  const raw = (names.reduce((sum, name) => sum + weights[name] * values[name][0], 0) / total) * 100;

  const limits: Limit[] = [];
  if (contractLimit) limits.push({ to: LIMITS.hard, is: "contract", what: contractLimit });
  if (!remoteOk && workplace !== "remote" && dates.windows.length > 0 && dates.windows.every((w) => w.remote_only)) {
    const until = dates.windows.map(({ end }) => end).sort().at(-1)!;
    limits.push({ to: LIMITS.hard, is: "availability", window: dates.windows[0].label, until });
  }
  const missing = languagesAsked(text).filter((language) => !candidate.languages.includes(language));
  if (missing.length > 0) limits.push({ to: LIMITS.hard, is: "language", missing });
  const word = candidate.excluded.find((excluded) => contains(fold(title), excluded));
  if (word) limits.push({ to: LIMITS.excluded, is: "title", word });
  else if (dates.stale) limits.push({ to: LIMITS.excluded, is: "stale", label: dates.stale });
  else if (place.tier === "visa") limits.push({ to: LIMITS.visa, is: "visa" });

  const parts = Object.fromEntries(
    names.map((name) => {
      const most = (weights[name] / total) * 100;
      return [name, { value: values[name][0], points: values[name][0] * most, most, reason: values[name][1] }];
    }),
  ) as Result["parts"];

  return {
    score: Math.min(round(raw * place.multiplier), ...limits.map(({ to }) => to)),
    raw,
    multiplier: place.multiplier,
    parts,
    limits,
  };
};
