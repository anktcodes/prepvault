import { OPTIONS_2026_B } from "./mockTestData";

export interface SampleQuestion {
  id: number;
  questionNumber: number;
  imageSource: any;
  options: string[];
  correctOption: number;
  section: "Maths" | "Computer" | "Reasoning";
}

// Local asset map for sample test questions (q1.jpg to q25.jpg)
const SAMPLE_IMAGES: { [key: number]: any } = {
  1: require("../../assets/mocktests/2026_B/q1.jpg"),
  2: require("../../assets/mocktests/2026_B/q2.jpg"),
  3: require("../../assets/mocktests/2026_B/q3.jpg"),
  4: require("../../assets/mocktests/2026_B/q4.jpg"),
  5: require("../../assets/mocktests/2026_B/q5.jpg"),
  6: require("../../assets/mocktests/2026_B/q6.jpg"),
  7: require("../../assets/mocktests/2026_B/q7.jpg"),
  8: require("../../assets/mocktests/2026_B/q8.jpg"),
  9: require("../../assets/mocktests/2026_B/q9.jpg"),
  10: require("../../assets/mocktests/2026_B/q10.jpg"),
  11: require("../../assets/mocktests/2026_B/q11.jpg"),
  12: require("../../assets/mocktests/2026_B/q12.jpg"),
  13: require("../../assets/mocktests/2026_B/q13.jpg"),
  14: require("../../assets/mocktests/2026_B/q14.jpg"),
  15: require("../../assets/mocktests/2026_B/q15.jpg"),
  16: require("../../assets/mocktests/2026_B/q16.jpg"),
  17: require("../../assets/mocktests/2026_B/q17.jpg"),
  18: require("../../assets/mocktests/2026_B/q18.jpg"),
  19: require("../../assets/mocktests/2026_B/q19.jpg"),
  20: require("../../assets/mocktests/2026_B/q20.jpg"),
  21: require("../../assets/mocktests/2026_B/q21.jpg"),
  22: require("../../assets/mocktests/2026_B/q22.jpg"),
  23: require("../../assets/mocktests/2026_B/q23.jpg"),
  24: require("../../assets/mocktests/2026_B/q24.jpg"),
  25: require("../../assets/mocktests/2026_B/q25.jpg"),
};

const SAMPLE_ANSWER_KEY: number[] = [
  1, 2, 3, 3, 1, 1, 1, 1, 2, 0, 0, 3, 3, 0, 3, 0, 2, 3, 1, 1, 0, 1, 0, 0, 2,
];

export const SAMPLE_TEST_DATA = {
  id: "sample-cbt-2026",
  title: "CUET PG Computer Science Sample CBT Test",
  durationMinutes: 30, // Shorter duration for 25 questions, or keep 90 if preferred
  totalQuestions: 25,
  syllabus: [
    "Mathematics: Algebra & Set Theory",
    "Computer Science: Operating Systems & Data Structures",
    "Reasoning & Aptitude: Logical Reasoning & Pattern Trends",
  ],
  questions: Array.from({ length: 25 }, (_, i) => {
    const qNum = i + 1;
    let section: "Maths" | "Computer" | "Reasoning" = "Computer";
    if (qNum <= 8) section = "Maths";
    else if (qNum <= 17) section = "Computer";
    else section = "Reasoning";

    return {
      id: qNum,
      questionNumber: qNum,
      imageSource: SAMPLE_IMAGES[qNum],
      options: OPTIONS_2026_B[qNum] ?? ["(1)", "(2)", "(3)", "(4)"],
      correctOption: SAMPLE_ANSWER_KEY[i] ?? 0,
      section,
    };
  }) as SampleQuestion[],
};
