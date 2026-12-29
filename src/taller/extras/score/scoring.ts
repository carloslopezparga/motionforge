import rules from "./rules.json";

/**
 * The score of Job Hunt Copilot, in the browser. The algorithm is the one in `jobhunt/scoring.py`; the words, the
 * patterns, the weights, the places and the made-up candidate come from its code (`scripts/web_data.py`), and
 * `tests/score.test.ts` checks this copy against postings that the Python has scored.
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
  /** Of each group one would do: "French or German". */
  | { to: number; is: "language"; missing: string[][] }
  | { to: number; is: "written"; language: string }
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

const { candidate, words, weights, limits: LIMITS, today: TODAY, patterns: SAYS } = rules;
export const ENOUGH = rules.enough;

// ------------------------------------------------------------------ text

/** Letters that are not another one with an accent: Wrocław, København, Straße. */
const LETTERS: Record<string, string> = words.letters;
const OTHER_LETTER = new RegExp(`[${Object.keys(LETTERS).join("")}]`, "g");
const fold = (text: string) =>
  text
    .replace(OTHER_LETTER, (letter) => LETTERS[letter])
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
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
/** "Stage" is an internship in French and Italian, and in English a phase or a theatre. */
const STAGE = new RegExp(SAYS.stage);
const titleOfInternship = (title: string) => looksLikeInternship(title) || STAGE.test(fold(title));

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

const MONTHS: Record<string, number> = { ...words.months, may: 5 };
const SEASONS = words.seasons as unknown as Record<string, [number, number]>;
const ENGLISH = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

const month = (name: string, year: number): Period => ({
  start: day(year, MONTHS[name], 1),
  end: lastDay(year, MONTHS[name]),
  label: `${name} ${year}`,
});
const season = (name: string, year: number): Period => ({
  start: day(year, SEASONS[name][0], 1),
  end: lastDay(year, SEASONS[name][1]),
  label: `${name} ${year}`,
});
const wholeYear = (year: number, label: string): Period => ({ start: `${year}-01-01`, end: `${year}-12-31`, label });
const fullYear = (year: string) => (year.length === 4 ? +year : 2000 + +year);

/** From one month to another. With the day in which it starts, that is when it is. */
const stretch = (first: string, begins: number, last: string, year: number, exact: boolean): Period => ({
  start: day(begins, MONTHS[first], 1),
  end: exact ? lastDay(begins, MONTHS[first]) : lastDay(year, MONTHS[last]),
  label: begins === year ? `${first}–${last} ${year}` : `${first} ${begins}–${last} ${year}`,
});

const every = (pattern: string) => new RegExp(pattern, "g");
const SEASON_YEAR = every(SAYS.seasonYear);
const YEAR_SEASON = every(SAYS.yearSeason);
const YEAR_TO_YEAR = every(SAYS.yearToYear);
const MONTHS_YEAR = every(SAYS.monthsYear);
const MONTH_YEAR = every(SAYS.monthYear);
const MONTH_NUMBER = every(SAYS.monthNumber);
const QUARTER = every(SAYS.quarter);
const OFF_CYCLE = every(SAYS.offCycle);
const COURSE = every(SAYS.course);
const ANY_YEAR = every(SAYS.anyYear);
const INTERN_YEAR = every(SAYS.internYear);
const SOON = new RegExp(SAYS.soon);

/** What a date is about is told by the closest of these words in its sentence: something else, or the job. */
const ABOUT = every(SAYS.about);
const ABOUT_IN_TITLE = every(SAYS.aboutInTitle);
const SENTENCE_END = every(SAYS.sentenceEnd);

/** "Starts in January, six months (until June 2027)": when it ends does not say when it starts. */
const isTheEnd = (text: string, start: number) => {
  const until = every(SAYS.until);
  until.lastIndex = Math.max(0, start - 40);
  return until.test(text.slice(0, start));
};

const isAbout = (text: string, start: number, end: number, about: RegExp): "job" | "other" | "" => {
  const kind = (match?: RegExpMatchArray) => (!match ? "" : match.groups?.other ? "other" : "job");
  const ends = [...text.slice(0, start).matchAll(SENTENCE_END)].map((m) => m.index + m[0].length);
  const before = [...text.slice(Math.max(0, ...ends), start).matchAll(about)];
  if (before.length > 0) return kind(before.at(-1));
  const [stop] = text.slice(end).matchAll(SENTENCE_END);
  const [after] = text.slice(end, Math.min(end + 25, stop ? end + stop.index : text.length)).matchAll(about);
  return kind(after);
};

/** When the job can be started. In a title every date is the one of the job, and a year alone is enough. */
const periodsIn = (text: string, title = false): Period[] => {
  const folded = fold(text);
  const found: { at: number; period: Period }[] = [];
  const used: [number, number][] = [];
  const add = (match: RegExpMatchArray, periods: Period[], sure = true) => {
    const start = match.index!;
    const end = start + match[0].length;
    if (used.some(([a, b]) => start < b && a < end)) return; // these words have already given a period
    used.push([start, end]);
    const about = isAbout(folded, start, end, title ? ABOUT_IN_TITLE : ABOUT);
    if (about === "other" || !(sure || title || about === "job") || isTheEnd(folded, start)) return;
    for (const period of periods) {
      if (period.end >= TODAY || title || about === "job") found.push({ at: start, period });
    }
  };

  for (const match of folded.matchAll(SEASON_YEAR)) {
    const [, name, long, short, next] = match;
    const year = fullYear(long ?? short);
    const [first, last] = SEASONS[name];
    if (first === 1 && next === pad((year + 1) % 100)) {
      add(match, [{ start: day(year, 11, 1), end: lastDay(year + 1, last), label: `${name} ${year}/${next}` }]);
    } else add(match, [season(name, year)]);
  }
  for (const match of folded.matchAll(YEAR_SEASON)) add(match, [season(match[2], +match[1])]);
  for (const match of folded.matchAll(YEAR_TO_YEAR)) {
    const [, date, first, dateAfter, begins, , last, , year] = match;
    add(match, [stretch(first, +begins, last, +year, Boolean(date ?? dateAfter))]);
  }
  for (const match of folded.matchAll(MONTHS_YEAR)) {
    const [, between, date, first, dateAfter, to, , last, , end] = match;
    const year = +end;
    const begins = MONTHS[first] <= MONTHS[last] ? year : year - 1; // "November to March 2027"
    if (between || to) add(match, [stretch(first, begins, last, year, Boolean(date ?? dateAfter))]);
    else add(match, [month(first, begins), month(last, year)]);
  }
  for (const match of folded.matchAll(MONTH_YEAR)) add(match, [month(match[1], fullYear(match[2] ?? match[3]))]);
  for (const match of folded.matchAll(MONTH_NUMBER)) {
    add(match, [month(ENGLISH[+(match[1] ?? match[4]) - 1], +(match[2] ?? match[3]))]);
  }
  for (const match of folded.matchAll(QUARTER)) {
    const [size, number] = match[1] ? [3, +match[1]] : [6, +match[2]];
    const year = +match[3];
    const label = `${match[0].slice(0, 2)} ${year}`;
    add(match, [{ start: day(year, size * (number - 1) + 1, 1), end: lastDay(year, size * number), label }], false);
  }
  for (const match of folded.matchAll(OFF_CYCLE)) {
    const year = +(match[1] ?? match[2]);
    add(match, [wholeYear(year, `off-cycle ${year}`)]);
  }
  if (SOON.test(folded) || (title && /\basap\b/.test(folded))) {
    const end = new Date(Date.parse(TODAY) + 60 * 864e5).toISOString().slice(0, 10);
    found.push({ at: folded.length, period: { start: TODAY, end, label: "ASAP" } });
  }
  if (found.length === 0) {
    for (const match of folded.matchAll(COURSE)) {
      const year = +match[1];
      if (+match[2] === (year + 1) % 100) {
        add(match, [{ start: `${year}-09-01`, end: `${year + 1}-08-31`, label: `${year}/${match[2]}` }], false);
      }
    }
    for (const match of folded.matchAll(title ? ANY_YEAR : INTERN_YEAR)) {
      const year = match[1] ?? match[2];
      add(match, [wholeYear(+year, year)]);
    }
  }
  return found.sort((a, b) => a.at - b.at).map(({ period }) => period);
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
  const periods = [...periodsIn(posting.title, true), ...periodsIn(posting.description)];
  if (periods.length === 0) return { value: 0.5, reason: reason("none"), windows, stale: null };
  const current = periods.filter(({ end }) => end >= TODAY);
  if (current.length === 0) {
    const inTitle = periodsIn(posting.title, true);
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

const YEARS = every(SAYS.years);
/** Not the big ones: "with over 20 years of experience" is the company introducing itself. */
const yearsAsked = (text: string) =>
  Math.max(0, ...[...fold(text).matchAll(YEARS)].map(([, years]) => Number(years)).filter((years) => years < rules.mostYears));

type ContractWhat = Extract<Reason, { is: "contract" }>["what"];
type ContractLimit = Extract<Limit, { is: "contract" }>["what"];

/** The candidate wants an internship: whatever is plainly something else has a limit too. */
const judgeContract = ({ title, description, contract }: Posting): [number, ContractWhat, ContractLimit | null] => {
  if (contract === "internship" || titleOfInternship(title)) return [1, "internship", null];
  if (contract === "full_time") return [0, "full-time", "full-time"];
  const head = description.slice(0, 1500);
  if (find(title, words.newGrad).length > 0) return [0, "new-grad", "new-grad"];
  if (yearsAsked(description) >= 2) return [0.05, "experience", "experience"];
  if (looksLikeInternship(head) || find(description, words.agreements).length > 0) return [0.5, "mentions", null];
  if (find(head, ["full-time", "full time", "permanent"]).length > 0) return [0.05, "looks-full", "no-sign"];
  return [0.2, "unclear", "no-sign"];
};

// ------------------------------------------------------------- languages

const LANGUAGE = new Map(Object.entries(words.languages).flatMap(([name, spellings]) => spellings.map((s) => [s, name])));
const ONE_LANGUAGE = every(SAYS.language);
const ANY_LANGUAGE = new RegExp(`(?<!\\w)${SAYS.language}`);
const ASKED = SAYS.asked.map(every);
/** In a title a market is the job; in the description it is mostly where the company sells. */
const MARKET = every(SAYS.market);
const TRIGGER = every(SAYS.trigger);
const SOFTENED = new RegExp(SAYS.softened);
const ONE_OF = new RegExp(SAYS.oneOf);
const SENTENCES = new RegExp(SAYS.sentences);
const FILLER = new Set([...words.filler, ",", "/", "&"]);
const CLAUSES = every(SAYS.clauses);
const SOFT_WORDS = new Set(words.soft);
const once = (names: string[]) => [...new Set(names)];

/** "english as well as french or dutch": English, and one of the other two. */
const groupsIn = (names: string): string[][] =>
  names.split(/\band\b|&|\by\b|\bas well as\b/).flatMap((part) => {
    const named = once([...part.matchAll(ONE_LANGUAGE)].map(([, name]) => LANGUAGE.get(name)!));
    return named.length > 1 && /\b(?:or|o|either)\b/.test(part) ? [named] : named.map((name) => [name]);
  });

/**
 * The parts of a sentence that ask for something, without the ones about what is liked: of "fluent in German (French is
 * a plus)", the first. What is in brackets is about what goes before: "French (preferred)".
 */
const clausesOf = (sentence: string) => {
  if (!SOFTENED.test(sentence)) return [sentence];
  const parts: { text: string; inside: boolean }[] = [];
  let start = 0;
  let inside = false;
  for (const cut of sentence.matchAll(CLAUSES)) {
    parts.push({ text: sentence.slice(start, cut.index), inside });
    start = cut.index + cut[0].length;
    inside = cut[0] === "(" || (inside && cut[0] !== ")");
  }
  parts.push({ text: sentence.slice(start), inside });
  const liked: boolean[] = [];
  parts.forEach((part, i) => {
    liked[i] = SOFTENED.test(part.text) || (part.inside && liked[i - 1]);
    if (!liked[i] || !(part.text.match(/[a-z]+/g) ?? []).every((word) => SOFT_WORDS.has(word))) return;
    const before = parts.slice(0, i).findLastIndex(({ text }) => ANY_LANGUAGE.test(text));
    if (before >= 0) liked[before] = true;
  });
  return parts.filter((_, i) => !liked[i]).map(({ text }) => text);
};

/** What it asks for: one language of each group. */
const languagesAsked = (text: string, title = false): string[][] => {
  const found = new Map<string, string[]>();
  const all = title ? [...ASKED, MARKET] : ASKED;
  // "with professional polish": in lower case it is not the one of Poland
  const sentences = fold(text.replace(/\bpolish\b/g, " ")).split(SENTENCES);
  for (const part of sentences.filter((sentence) => ANY_LANGUAGE.test(sentence)).flatMap(clausesOf)) {
    let groups = all.flatMap((pattern) => [...part.matchAll(pattern)].flatMap(([, names]) => groupsIn(names)));
    for (const [, after] of part.matchAll(TRIGGER)) {
      const said = after.match(/[a-z]+|[,/&]/g) ?? [];
      const end = said.findIndex((word) => !LANGUAGE.has(word) && !FILLER.has(word));
      groups.push(...groupsIn(said.slice(0, end < 0 ? undefined : end).join(" ")));
    }
    if (ONE_OF.test(part) && once(groups.flat()).length > 1) groups = [once(groups.flat())];
    for (const group of groups) {
      const within = (other: string[]) => other.length > group.length && group.every((name) => other.includes(name));
      if (!groups.some(within) && !found.has(group.join())) found.set(group.join(), group);
    }
  }
  return [...found.values()];
};

const languagesMissing = ({ title, description }: Posting) => {
  const asked = new Map([...languagesAsked(title, true), ...languagesAsked(description)].map((g) => [g.join(), g]));
  const alone = [...asked.values()].filter((group) => group.length === 1).flat();
  return [...asked.values()].filter(
    (group) =>
      !group.some((name) => candidate.languages.includes(name)) &&
      (group.length === 1 || !group.some((name) => alone.includes(name))), // with German, "French or German" is told
  );
};

/** The language of the posting itself. English if there is a doubt, or if it says it all in English too. */
const writtenIn = (text: string) => {
  const { enough, english, clear } = rules.writtenIn;
  const all = fold(text).match(/[a-z]+/g) ?? [];
  if (all.length < enough) return "English";
  const share = (common: string[]) => all.filter((word) => common.includes(word)).length / all.length;
  const shares = Object.entries(words.common).map(([name, common]) => ({ name, part: share(common) }));
  const best = shares.reduce((a, b) => (b.part > a.part ? b : a));
  const said = shares.find(({ name }) => name === "English")!.part;
  return said < english && best.part > clear ? best.name : "English";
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
  const missing = languagesMissing(posting);
  const language = writtenIn(description);
  if (missing.length > 0) limits.push({ to: LIMITS.hard, is: "language", missing });
  else if (language !== "English" && !candidate.languages.includes(language)) {
    limits.push({ to: LIMITS.hard, is: "written", language });
  }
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
