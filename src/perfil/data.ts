/**
 * The facts the profile loops draw: a date and a few numbers. They are fixed
 * here (not read from a clock or an API) so every frame of a render agrees;
 * update them before `npm run perfil` when they move.
 */

/** The day the cards are rendered for (the degree's "today" marker). */
export const PERFIL_TODAY = "2026-12-10";

/** Degree: from the first day of class to graduation. */
export const DEGREE = {
  start: "2023-09-01",
  end: "2028-06-30",
  thesis: "2028-01-15",
};

/** Public code by language (GitHub API, carloslopezparga/carloslopezparga scripts/data/languages.json). */
export const LANGUAGES: readonly [string, number][] = [
  ["TypeScript", 0.565],
  ["Python", 0.189],
  ["Astro", 0.095],
  ["CSS", 0.055],
  ["HTML", 0.054],
  ["Svelte", 0.028],
  ["Other", 0.014],
];

/** The stack: languages → projects → frameworks and tools. */
export const STACK = {
  languages: ["Python", "TypeScript", "SQL", "LLMs · Claude", "n8n"],
  projects: [
    "Job Hunt Copilot",
    "Cool Evolve",
    "Quant Vol Stack",
    "Oleacarb",
    "Motion Forge",
    "Portfolio",
    "Automations",
    "This Profile",
  ],
  tools: [
    "Next.js",
    "Astro",
    "Svelte",
    "Tailwind CSS",
    "three.js",
    "GSAP",
    "Remotion",
    "d3",
    "SQLite",
    "Jinja2",
    "pytest",
    "Playwright",
    "Telegram bots",
    "Vercel",
    "GitHub Actions",
  ],
  uses: {
    "Job Hunt Copilot": [
      ["Python", "SQL", "LLMs · Claude"],
      ["SQLite", "Jinja2", "pytest", "Telegram bots"],
    ],
    "Cool Evolve": [["Python", "LLMs · Claude", "TypeScript"], []],
    "Quant Vol Stack": [["Python"], ["pytest"]],
    Oleacarb: [
      ["TypeScript"],
      ["Astro", "Svelte", "d3", "three.js", "Playwright", "Vercel"],
    ],
    "Motion Forge": [
      ["TypeScript", "LLMs · Claude"],
      ["Next.js", "three.js", "GSAP", "Remotion"],
    ],
    Portfolio: [
      ["TypeScript", "LLMs · Claude"],
      ["Next.js", "Tailwind CSS", "three.js", "Vercel"],
    ],
    Automations: [["n8n", "LLMs · Claude"], []],
    "This Profile": [["Python"], ["Remotion", "GitHub Actions"]],
  } as Record<string, [string[], string[]]>,
};

const day = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / 86_400_000;

/** How far through the degree PERFIL_TODAY is, 0–1. */
export const degreeProgress = (): number => {
  const start = day(DEGREE.start);
  const end = day(DEGREE.end);
  return Math.min(1, Math.max(0, (day(PERFIL_TODAY) - start) / (end - start)));
};

/** Where a date falls in the degree, 0–1. */
export const degreeAt = (iso: string): number =>
  (day(iso) - day(DEGREE.start)) / (day(DEGREE.end) - day(DEGREE.start));
