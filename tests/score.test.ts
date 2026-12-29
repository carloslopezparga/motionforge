import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { CRITERIA, scorePosting, type Limit, type Posting, type Reason } from "../src/taller/extras/score/scoring";
import { sayLimit, WORDS } from "../src/taller/extras/score/words";

/** Postings scored by the Python of Job Hunt Copilot: `python scripts/web_data.py cases 300`, in its repository. */
type Case = {
  posting: Posting;
  score: number;
  raw: number;
  components: Record<string, number>;
  notes: Record<string, string>;
  limits: [to: number, why: string][];
};
const FILE = process.env.SCORE_CASES ?? "tests/fixtures/score-cases.json";
const cases: Case[] = JSON.parse(readFileSync(FILE, "utf8"));

/** The reason, in the words of the Python. */
const note = (reason: Reason, posting: Posting): string => {
  switch (reason.is) {
    case "role":
      return reason.where === "title" ? `role '${reason.role}' ✓` : `role '${reason.role}' in description`;
    case "no-role":
      return "role ✗";
    case "contract":
      return {
        internship: "internship ✓",
        "full-time": "full-time ✗",
        "new-grad": "new grad ✗",
        experience: "experience required ✗",
        mentions: "contract unclear (mentions internship)",
        "looks-full": "likely full-time ✗",
        unclear: "contract unclear",
      }[reason.what];
    case "skills":
      return reason.found.length ? `skills: ${reason.found.slice(0, 4).join(", ")}` : "skills: no overlap";
    case "sector":
      return `${posting.sector} ${reason.fits ? "✓" : "✗"}`;
    case "dates":
      return {
        none: "dates not stated",
        past: `${reason.label} already past`,
        outside: `${reason.label} outside availability`,
        fits: `${reason.label} fits '${reason.window}'`,
      }[reason.what];
    case "remote":
      return {
        remote: "remote ✓",
        "no-window": "no compatible window",
        "on-site": "on-site OK",
        "needs-remote": "needs remote ✗",
      }[reason.what];
    case "location":
      return "";
  }
};

/** The limit, in the words of the Python. */
const why = (limit: Limit): string => {
  switch (limit.is) {
    case "contract":
      return {
        "full-time": "full-time role, internship wanted",
        "new-grad": "new-grad role, internship wanted",
        experience: "needs experience, internship wanted",
        "no-sign": "no sign of an internship",
      }[limit.what];
    case "availability":
      return `on-site but starts in '${limit.window}' (remote only until ${limit.until})`;
    case "language":
      return `requires ${limit.missing.map((group) => group.join(" or ")).join(", ")} (not in profile at B2+)`;
    case "written":
      return `written in ${limit.language} (not in profile at B2+)`;
    case "title":
      return `'${limit.word}' in title`;
    case "stale":
      return `${limit.label} already past`;
    case "visa":
      return "needs a visa you do not have";
  }
};

test(`the score is the one the Python gives (${cases.length} postings)`, () => {
  for (const { posting, ...expected } of cases) {
    const got = scorePosting(posting);
    const about = JSON.stringify(posting);
    assert.equal(got.score, expected.score, about);
    assert.ok(Math.abs(got.raw - expected.raw) < 1e-5, about);
    assert.deepEqual(got.limits.map((limit) => [limit.to, why(limit)]), expected.limits, about);
    for (const name of CRITERIA) {
      assert.ok(Math.abs(got.parts[name].value - expected.components[name]) < 1e-5, `${name}: ${about}`);
      if (name !== "location") assert.equal(note(got.parts[name].reason, posting), expected.notes[name], about);
    }
  }
});

test("the parts add up to what is on the page", () => {
  for (const { posting } of cases) {
    const { parts, raw } = scorePosting(posting);
    const total = CRITERIA.reduce((sum, name) => sum + parts[name].points, 0);
    assert.ok(Math.abs(total - raw) < 1e-9);
    assert.equal(Math.round(CRITERIA.reduce((sum, name) => sum + parts[name].most, 0)), 100);
  }
});

test("a language that is missing is told in the words of each one", () => {
  const say = (lang: "es" | "en", posting: Partial<Posting>) => {
    const { limits } = scorePosting({ ...cases[0].posting, title: "Intern", description: "", ...posting });
    return limits.filter(({ is }) => is === "language" || is === "written").map((it) => sayLimit(lang, WORDS[lang], it));
  };
  const either = { description: "Fluent in French or German. Fluent Korean is required." };
  assert.deepEqual(say("es", either), ["pide francés o alemán y coreano y no llega a un B2"]);
  assert.deepEqual(say("en", either), ["it asks for French or German and Korean, and Alex is below B2"]);
  assert.deepEqual(say("en", { description: "Fluent in French, Spanish, or German." }), []);
  for (const lang of ["es", "en"] as const) {
    const french = WORDS[lang].cambios.find(({ nombre }) => /franc|French/.test(nombre))!;
    assert.deepEqual(say(lang, french.cambio), [
      { es: "está escrita en francés y no llega a un B2", en: "it is written in French, and Alex is below B2" }[lang],
    ]);
  }
});
