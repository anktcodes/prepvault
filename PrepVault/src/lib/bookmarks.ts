import AsyncStorage from "@react-native-async-storage/async-storage";
import type { MockSection } from "./mockAnalysis";

const BOOKMARKS_STORAGE_KEY = "prepvault_bookmarks_v1";

export interface BookmarkedQuestion {
  key: string; // e.g. "full:2024:12" or "sample:2026_B:5"
  testType: "full" | "sample";
  year: string;
  questionNumber: number;
  section: MockSection;
  selectedOption: number | null;
  correctOption: number;
  selectedOptionText?: string;
  correctOptionText?: string;
  isCorrect: boolean;
  bookmarkedAt: string;
}

export function buildBookmarkKey(
  testType: "full" | "sample",
  year: string,
  questionNumber: number,
): string {
  return `${testType}:${year}:${questionNumber}`;
}

export async function getBookmarks(): Promise<BookmarkedQuestion[]> {
  try {
    const raw = await AsyncStorage.getItem(BOOKMARKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Failed to load bookmarks:", error);
    return [];
  }
}

export async function toggleBookmark(
  item: Omit<BookmarkedQuestion, "key" | "bookmarkedAt">,
): Promise<{ list: BookmarkedQuestion[]; added: boolean }> {
  const key = buildBookmarkKey(item.testType, item.year, item.questionNumber);
  const current = await getBookmarks();
  const exists = current.some((b) => b.key === key);

  let next: BookmarkedQuestion[];
  let added: boolean;

  if (exists) {
    next = current.filter((b) => b.key !== key);
    added = false;
  } else {
    next = [
      { ...item, key, bookmarkedAt: new Date().toISOString() },
      ...current,
    ];
    added = true;
  }

  await AsyncStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(next));
  return { list: next, added };
}

export async function removeBookmark(
  key: string,
): Promise<BookmarkedQuestion[]> {
  const current = await getBookmarks();
  const next = current.filter((b) => b.key !== key);
  await AsyncStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(next));
  return next;
}
