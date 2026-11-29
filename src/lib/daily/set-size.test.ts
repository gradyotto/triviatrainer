import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SCORING } from "@/config/scoring";
import { attemptAfterTrim, trimmedQuestionIds } from "./set-size";

function ids(length: number): string[] {
  return Array.from({ length }, (_, index) => `q${index}`);
}

describe("stored daily set length", () => {
  it("trims an oversized set whose tail has not been answered", () => {
    const stored = ids(20);
    const result = trimmedQuestionIds({
      questionIds: stored,
      answeredOrdinals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
      questionCount: SCORING.questionCount,
    });
    assert.equal(result.trimmed, true);
    assert.deepEqual(result.ids, stored.slice(0, SCORING.questionCount));
  });

  it("leaves a legacy 20-question day alone once someone answered past the new length", () => {
    const stored = ids(20);
    const result = trimmedQuestionIds({
      questionIds: stored,
      answeredOrdinals: [0, 19],
      questionCount: SCORING.questionCount,
    });
    assert.equal(result.trimmed, false);
    assert.equal(result.ids.length, 20);
  });

  it("leaves a set that is already the configured length", () => {
    const stored = ids(SCORING.questionCount);
    const result = trimmedQuestionIds({
      questionIds: stored,
      answeredOrdinals: [],
      questionCount: SCORING.questionCount,
    });
    assert.equal(result.trimmed, false);
    assert.equal(result.ids, stored);
  });

  it("finishes an attempt that has already moved past the trimmed set", () => {
    const next = attemptAfterTrim(
      { status: "in_progress", phase: "question", currentIndex: 10 },
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
      SCORING.questionCount,
    );
    assert.deepEqual(next, {
      status: "completed",
      phase: "feedback",
      currentIndex: SCORING.questionCount - 1,
    });
  });

  it("keeps an attempt that is still inside the trimmed set", () => {
    assert.equal(
      attemptAfterTrim(
        { status: "in_progress", phase: "question", currentIndex: 2 },
        [0, 1],
        SCORING.questionCount,
      ),
      null,
    );
  });

  it("does not reopen a finished legacy attempt", () => {
    assert.equal(
      attemptAfterTrim(
        { status: "completed", phase: "feedback", currentIndex: 19 },
        [0, 19],
        SCORING.questionCount,
      ),
      null,
    );
  });
});
