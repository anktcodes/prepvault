import {
  MOCK_TESTS_BY_YEAR,
  type MockQuestion,
  type MockTestYear,
} from "./mockTestData";

// Hand-picked 30 standalone image questions (6 per paper, balanced across Maths / Computer / Reasoning).
// Uses 2026_B Q26+ so there is no overlap with the 25-question sample test (2026_B Q1–Q25),
// and skips 2023 Q1–Q5 so no passage image is required.
const PICKS: { year: MockTestYear; qNums: number[] }[] = [
  { year: "2026_A", qNums: [2, 12, 23, 35, 43, 55] },
  { year: "2026_B", qNums: [28, 34, 41, 49, 58, 66] },
  { year: "2025", qNums: [3, 14, 24, 37, 45, 56] },
  { year: "2024", qNums: [4, 15, 26, 38, 48, 59] },
  { year: "2023", qNums: [12, 22, 34, 46, 58, 70] },
];

const buildFreeTest30Questions = (): MockQuestion[] => {
  const result: MockQuestion[] = [];
  let nextId = 1;

  for (const { year, qNums } of PICKS) {
    const sourceQuestions = MOCK_TESTS_BY_YEAR[year].questions;
    for (const qNum of qNums) {
      const found = sourceQuestions.find((q) => q.questionNumber === qNum);
      if (found) {
        result.push({
          ...found,
          id: nextId,
          questionNumber: nextId,
        });
        nextId += 1;
      }
    }
  }

  return result;
};

export const FREE_TEST_30_DATA = {
  id: "free-mock-30",
  title: "CUET PG CS 30-Question Free Mock Test",
  durationMinutes: 40,
  totalQuestions: 30,
  syllabus: [
    "Mixed practice across 2023–2026 PYQ papers (6 questions per paper)",
    "Mathematics: Algebra, Calculus, Probability & Coordinate Geometry",
    "Computer Science: OS, Data Structures, Digital Logic & COA",
    "Reasoning & Aptitude: Logical Series, Verbal & Quantitative Reasoning",
  ],
  questions: buildFreeTest30Questions(),
};
