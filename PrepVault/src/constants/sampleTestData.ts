import { MOCK_TESTS_BY_YEAR } from "./mockTestData";

export interface SampleQuestion {
  id: number;
  questionNumber: number;
  imageSource: any;
  options: string[];
  correctOption: number;
  section: "Maths" | "Computer" | "Reasoning";
}

// Derived directly from 2026_B Q1–Q25 so section tags, options, answer keys,
// and Supabase image paths always stay in sync (Q1–Q20 Reasoning, Q21–Q25 Maths).
export const SAMPLE_TEST_DATA = {
  id: "sample-cbt-2026",
  title: "CUET PG Computer Science Sample CBT Test",
  durationMinutes: 30,
  totalQuestions: 25,
  syllabus: [
    "Reasoning & Aptitude: Series, Odd One Out, Syllogisms & Figures (Q1–Q20)",
    "Mathematics: Sets, Matrices, Calculus & Coordinate Geometry (Q21–Q25)",
  ],
  questions: MOCK_TESTS_BY_YEAR["2026_B"].questions.slice(
    0,
    25,
  ) as SampleQuestion[],
};
