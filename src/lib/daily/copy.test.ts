import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { SCORING } from "@/config/scoring";
import { answerWithoutBonus } from "@/lib/bonus-reveal";
import { dailyShareText } from "./share";
import {
  beatTodayLabel,
  bonusResultCopy,
  dailyIntro,
  dailyPageDescription,
  DEFAULT_DAILY_CTA,
  homepageDailySubtitle,
  isBonusPlayed,
  playerAnswerText,
  progressLabel,
} from "./copy";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");

function source(path: string): string {
  return readFileSync(join(root, path), "utf8");
}

describe("daily copy follows the configured length", () => {
  it("builds the homepage, button, intro, and metadata from the count", () => {
    const count = SCORING.questionCount;
    assert.match(
      homepageDailySubtitle(count),
      new RegExp(`^The same ${count} questions for everyone, every day`),
    );
    assert.equal(beatTodayLabel(count), `Beat today's ${count}`);
    assert.match(dailyIntro(count), new RegExp(`same ${count} fill-in questions`));
    assert.match(dailyPageDescription(count), new RegExp(`same ${count} fill-in`));
    assert.equal(DEFAULT_DAILY_CTA, "Play today's challenge");
    assert.equal(progressLabel(1, count), `Question 2 of ${count}`);
    assert.equal(progressLabel(10, 20), "Question 11 of 20");
    assert.match(source("src/app/page.tsx"), /homepageDailySubtitle/);
    assert.match(source("src/components/analytics/posthog.tsx"), /beatTodayLabel/);
    assert.match(source("src/components/answer-lines.tsx"), /playerAnswerText/);
    assert.match(source("src/components/daily/daily-challenge.tsx"), /bonusResultCopy/);
    assert.match(source("src/lib/daily/service.ts"), /trimmedQuestionIds/);
  });

  it("does not bake a daily length into the screens that render it", () => {
    const files = [
      "src/app/page.tsx",
      "src/app/daily/page.tsx",
      "src/components/analytics/posthog.tsx",
      "src/components/daily/daily-challenge.tsx",
      "src/components/train/question-card.tsx",
      "docs/posthog.md",
      ".env.example",
      "README.md",
    ];
    for (const file of files) {
      const text = source(file);
      assert.doesNotMatch(text, /Beat today's \d+/, file);
      assert.doesNotMatch(text, /same \d+ questions/, file);
      assert.doesNotMatch(text, /Question \d+ of \d+/, file);
    }
  });

  it("shares whatever total the stored set actually had", () => {
    const legacy = dailyShareText({
      gameDate: "2026-11-27",
      score: 10,
      correct: 1,
      total: 20,
      marks: [true],
    });
    assert.match(legacy, /1\/20/);
    const today = dailyShareText({
      gameDate: "2026-11-29",
      score: 10,
      correct: 1,
      total: SCORING.questionCount,
      marks: [true],
    });
    assert.match(today, new RegExp(`1/${SCORING.questionCount}`));
    assert.equal(today.includes("1/20"), false);
  });
});

describe("wrong-answer feedback", () => {
  it("shows the typed response, and (no answer) when it is blank", () => {
    assert.equal(playerAnswerText("hawking"), "hawking");
    assert.equal(playerAnswerText("  hawking  "), "hawking");
    assert.equal(playerAnswerText(""), "(no answer)");
    assert.equal(playerAnswerText("   "), "(no answer)");
    assert.equal(playerAnswerText(null), "(no answer)");
    assert.equal(playerAnswerText(undefined), "(no answer)");
  });

  it("does not treat an unplayed bonus as a miss that leaks the first name", () => {
    assert.equal(
      isBonusPlayed({
        bonusCorrect: null,
        bonusSkipped: false,
        bonusResponse: null,
        bonusPoints: 0,
      }),
      false,
    );
    assert.equal(
      answerWithoutBonus("Alexander Fleming", ["Alexander"]),
      "Fleming",
    );
  });

  it("labels a missed first-name bonus instead of appending the name", () => {
    const copy = bonusResultCopy({
      prompt: "What was Fleming's first name?",
      answer: "Alexander",
      response: "Alex",
      skipped: false,
      correct: false,
      points: 0,
      note: null,
    });
    assert.equal(copy.heading, "Bonus missed");
    assert.equal(copy.response, "Alex");
    assert.equal(copy.responseLabel, "Your bonus answer");
    assert.equal(copy.answerLabel, "First name");
    assert.equal(copy.answer, "Alexander");
    assert.equal(copy.heading.includes("Alexander"), false);

    const blank = bonusResultCopy({
      prompt: "What was Fleming's first name?",
      answer: "Alexander",
      response: " ",
      skipped: false,
      correct: false,
      points: 0,
      note: null,
    });
    assert.equal(blank.response, "(no answer)");
  });

  it("keeps an auto-awarded bonus on the heading, without a fake typed answer", () => {
    const copy = bonusResultCopy({
      prompt: "What was Fleming's first name?",
      answer: "Alexander",
      response: null,
      skipped: false,
      correct: true,
      points: 50,
      note: "Full name! +50 bonus",
    });
    assert.equal(copy.heading, "Full name! +50 bonus");
    assert.equal(copy.response, null);
    assert.equal(copy.answerLabel, "First name");
  });
});
