import AsyncStorage from "@react-native-async-storage/async-storage";

const ATTEMPTS_STORAGE_KEY = "prepvault_mock_attempts_v1";

export type MockSection = "Maths" | "Computer" | "Reasoning";

export interface QuestionAttemptDetail {
  questionNumber: number;
  section: MockSection;
  selectedOption: number | null;
  correctOption: number;
  selectedOptionText?: string;
  correctOptionText?: string;
  isCorrect: boolean;
}

export interface SectionStat {
  section: MockSection;
  total: number;
  correct: number;
  incorrect: number;
  unattempted: number;
  score: number;
  maxScore: number;
  accuracy: number;
}

export interface MockAttemptRecord {
  id: string;
  testType: "full" | "sample";
  year: string;
  title: string;
  completedAt: string;
  durationSecondsUsed: number;
  score: number;
  maxScore: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  totalQuestions: number;
  accuracy: number;
  sectionStats: SectionStat[];
  questionResults: QuestionAttemptDetail[];
}

export interface BuildAttemptInput {
  testType: "full" | "sample";
  year: string;
  title: string;
  durationSecondsUsed: number;
  questions: {
    id: number;
    questionNumber: number;
    options?: string[];
    correctOption: number;
    section: MockSection;
  }[];
  answers: Record<number, number>;
}

const SECTIONS: MockSection[] = ["Maths", "Computer", "Reasoning"];

/** Build a complete attempt record with section-wise and per-question metrics. */
export function buildMockAttemptRecord(
  input: BuildAttemptInput,
): MockAttemptRecord {
  let score = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let unattemptedCount = 0;

  const sectionBuckets: Record<
    MockSection,
    { total: number; correct: number; incorrect: number; unattempted: number; score: number }
  > = {
    Maths: { total: 0, correct: 0, incorrect: 0, unattempted: 0, score: 0 },
    Computer: { total: 0, correct: 0, incorrect: 0, unattempted: 0, score: 0 },
    Reasoning: { total: 0, correct: 0, incorrect: 0, unattempted: 0, score: 0 },
  };

  const questionResults: QuestionAttemptDetail[] = input.questions.map((q) => {
    const selected = input.answers[q.id];
    const bucket = sectionBuckets[q.section];
    bucket.total += 1;
    const correctOptionText = q.options?.[q.correctOption];
    const selectedOptionText =
      selected !== undefined ? q.options?.[selected] : undefined;

    if (selected === undefined) {
      unattemptedCount += 1;
      bucket.unattempted += 1;
      return {
        questionNumber: q.questionNumber,
        section: q.section,
        selectedOption: null,
        correctOption: q.correctOption,
        correctOptionText,
        isCorrect: false,
      };
    }

    if (selected === q.correctOption) {
      correctCount += 1;
      score += 4;
      bucket.correct += 1;
      bucket.score += 4;
      return {
        questionNumber: q.questionNumber,
        section: q.section,
        selectedOption: selected,
        correctOption: q.correctOption,
        selectedOptionText,
        correctOptionText,
        isCorrect: true,
      };
    }

    incorrectCount += 1;
    score -= 1;
    bucket.incorrect += 1;
    bucket.score -= 1;
    return {
      questionNumber: q.questionNumber,
      section: q.section,
      selectedOption: selected,
      correctOption: q.correctOption,
      selectedOptionText,
      correctOptionText,
      isCorrect: false,
    };
  });

  const attempted = correctCount + incorrectCount;
  const accuracy =
    attempted > 0 ? Math.round((correctCount / attempted) * 100) : 0;

  const sectionStats: SectionStat[] = SECTIONS.filter(
    (s) => sectionBuckets[s].total > 0,
  ).map((s) => {
    const b = sectionBuckets[s];
    const secAttempted = b.correct + b.incorrect;
    return {
      section: s,
      total: b.total,
      correct: b.correct,
      incorrect: b.incorrect,
      unattempted: b.unattempted,
      score: b.score,
      maxScore: b.total * 4,
      accuracy: secAttempted > 0 ? Math.round((b.correct / secAttempted) * 100) : 0,
    };
  });

  return {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    testType: input.testType,
    year: input.year,
    title: input.title,
    completedAt: new Date().toISOString(),
    durationSecondsUsed: Math.max(0, input.durationSecondsUsed),
    score,
    maxScore: input.questions.length * 4,
    correctCount,
    incorrectCount,
    unattemptedCount,
    totalQuestions: input.questions.length,
    accuracy,
    sectionStats,
    questionResults,
  };
}

export async function getMockAttempts(): Promise<MockAttemptRecord[]> {
  try {
    const raw = await AsyncStorage.getItem(ATTEMPTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as MockAttemptRecord[]) : [];
  } catch {
    return [];
  }
}

export async function saveMockAttempt(
  attempt: MockAttemptRecord,
): Promise<void> {
  const existing = await getMockAttempts();
  const next = [attempt, ...existing];
  await AsyncStorage.setItem(ATTEMPTS_STORAGE_KEY, JSON.stringify(next));
}

export async function deleteMockAttempt(
  attemptId: string,
): Promise<MockAttemptRecord[]> {
  const existing = await getMockAttempts();
  const next = existing.filter((item) => item.id !== attemptId);
  await AsyncStorage.setItem(ATTEMPTS_STORAGE_KEY, JSON.stringify(next));
  return next;
}
