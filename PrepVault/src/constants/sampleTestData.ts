import { OPTIONS_2026_B } from "./mockTestData";

export interface SampleQuestion {
  id: number;
  questionNumber: number;
  imageSource: any;
  options: string[];
  correctOption: number;
  section: "Maths" | "Computer" | "Reasoning";
}

const SAMPLE_ANSWER_KEY: number[] = [
  1, 2, 3, 3, 1, 1, 1, 1, 2, 0, 0, 3, 3, 0, 3, 0, 2, 3, 1, 1, 0, 1, 0, 0, 2,
];

export const SAMPLE_TEST_DATA = {
  id: "sample-cbt-2026",
  title: "CUET PG Computer Science Sample CBT Test",
  durationMinutes: 30,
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
      imageSource: { storagePath: `assets/2026_B/q${qNum}.jpg` },
      options: OPTIONS_2026_B[qNum] ?? ["(1)", "(2)", "(3)", "(4)"],
      correctOption: SAMPLE_ANSWER_KEY[i] ?? 0,
      section,
    };
  }) as SampleQuestion[],
};
