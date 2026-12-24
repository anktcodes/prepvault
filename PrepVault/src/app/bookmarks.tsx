import Ionicons from "@expo/vector-icons/Ionicons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  MOCK_TESTS_BY_YEAR,
  type MockQuestion,
  type MockTestYear,
} from "../constants/mockTestData";
import { useTheme, useThemedStyles } from "../context/ThemeContext";
import {
  getBookmarks,
  removeBookmark,
  type BookmarkedQuestion,
} from "../lib/bookmarks";

function resolveQuestion(item: BookmarkedQuestion): MockQuestion | undefined {
  const test = MOCK_TESTS_BY_YEAR[item.year as MockTestYear];
  if (!test) return undefined;
  return test.questions.find((q) => q.questionNumber === item.questionNumber);
}

export default function BookmarksScreen() {
  const styles = useThemedStyles(baseStyles, ["imageWrapper"]);
  const { colors } = useTheme();
  const router = useRouter();
  const [bookmarks, setBookmarks] = useState<BookmarkedQuestion[]>([]);
  const [filter, setFilter] = useState<string>("all");

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getBookmarks().then((list) => {
        if (active) setBookmarks(list);
      });
      return () => {
        active = false;
      };
    }, []),
  );

  const years = useMemo(() => {
    return Array.from(new Set(bookmarks.map((b) => b.year))).sort().reverse();
  }, [bookmarks]);

  const filtered = useMemo(() => {
    if (filter === "all") return bookmarks;
    if (filter === "wrong") return bookmarks.filter((b) => !b.isCorrect);
    return bookmarks.filter((b) => b.year === filter);
  }, [bookmarks, filter]);

  async function handleRemove(key: string) {
    const next = await removeBookmark(key);
    setBookmarks(next);
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#ffffff" />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Bookmarked Questions</Text>
          <Text style={styles.headerSubtitle}>
            {bookmarks.length} saved for revision
          </Text>
        </View>
      </View>

      {bookmarks.length === 0 ? (
        <View style={styles.emptyWrap}>
          <View style={styles.emptyIconCircle}>
            <Ionicons name="bookmark-outline" size={34} color="#f59e0b" />
          </View>
          <Text style={styles.emptyTitle}>No Bookmarked Questions</Text>
          <Text style={styles.emptySubtitle}>
            Open any mock test inside Tests Analysis and tap the bookmark icon
            next to tricky or wrong questions to save them here.
          </Text>
          <Pressable
            style={styles.emptyBtn}
            onPress={() => router.push("/analysis" as any)}
          >
            <Text style={styles.emptyBtnText}>Go to Tests Analysis</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {/* Filter chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {[
              { key: "all", label: `All (${bookmarks.length})` },
              {
                key: "wrong",
                label: `Wrong (${bookmarks.filter((b) => !b.isCorrect).length})`,
              },
              ...years.map((y) => ({ key: y, label: y })),
            ].map((chip) => {
              const active = filter === chip.key;
              return (
                <Pressable
                  key={chip.key}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setFilter(chip.key)}
                >
                  <Text
                    style={[styles.chipText, active && styles.chipTextActive]}
                  >
                    {chip.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {filtered.map((item) => {
            const q = resolveQuestion(item);
            const resolvedImg = q?.imageSource
              ? Image.resolveAssetSource(q.imageSource)
              : null;
            const resolvedPassage = q?.passageImageSource
              ? Image.resolveAssetSource(q.passageImageSource)
              : null;

            return (
              <View key={item.key} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.metaRow}>
                    <View style={styles.yearBadge}>
                      <Text style={styles.yearBadgeText}>{item.year}</Text>
                    </View>
                    <Text style={styles.qTitle}>
                      Q.{item.questionNumber} • {item.section}
                    </Text>
                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor:
                            item.selectedOption === null
                              ? "#f1f5f9"
                              : item.isCorrect
                                ? "#dcfce7"
                                : "#fee2e2",
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusText,
                          {
                            color:
                              item.selectedOption === null
                                ? "#64748b"
                                : item.isCorrect
                                  ? "#15803d"
                                  : "#b91c1c",
                          },
                        ]}
                      >
                        {item.selectedOption === null
                          ? "Skipped"
                          : item.isCorrect
                            ? "Correct"
                            : "Wrong"}
                      </Text>
                    </View>
                  </View>
                  <Pressable
                    onPress={() => handleRemove(item.key)}
                    hitSlop={8}
                    accessibilityLabel="Remove bookmark"
                  >
                    <Ionicons name="bookmark" size={20} color="#f59e0b" />
                  </Pressable>
                </View>

                {q?.passageImageSource ? (
                  <View style={styles.imageWrapper}>
                    <Text style={styles.passageLabel}>Passage:</Text>
                    <Image
                      source={q.passageImageSource}
                      style={{
                        width: "100%",
                        height: undefined,
                        aspectRatio:
                          resolvedPassage?.width && resolvedPassage?.height
                            ? resolvedPassage.width / resolvedPassage.height
                            : 1.1,
                      }}
                      resizeMode="contain"
                    />
                  </View>
                ) : null}

                {q?.questionText ? (
                  <Text style={[styles.questionText, { color: colors.text }]}>
                    {q.questionText}
                  </Text>
                ) : null}

                {q?.imageSource ? (
                  <View style={styles.imageWrapper}>
                    <Image
                      source={q.imageSource}
                      style={{
                        width: "100%",
                        height: undefined,
                        aspectRatio:
                          resolvedImg?.width && resolvedImg?.height
                            ? resolvedImg.width / resolvedImg.height
                            : 1.8,
                      }}
                      resizeMode="contain"
                    />
                  </View>
                ) : null}

                {q ? (
                  <View style={styles.optionsList}>
                    {q.options.map((opt, idx) => {
                      const isKey = idx === item.correctOption;
                      const isWrongPick =
                        item.selectedOption === idx && !isKey;
                      return (
                        <View
                          key={idx}
                          style={[
                            styles.optionItem,
                            isKey && styles.optionCorrect,
                            isWrongPick && styles.optionWrong,
                          ]}
                        >
                          <Text
                            style={[
                              styles.optionText,
                              isKey && { color: "#15803d", fontWeight: "700" },
                              isWrongPick && {
                                color: "#b91c1c",
                                fontWeight: "600",
                              },
                            ]}
                          >
                            {opt}
                          </Text>
                          {isKey && (
                            <Ionicons
                              name="checkmark-circle"
                              size={16}
                              color="#15803d"
                            />
                          )}
                          {isWrongPick && (
                            <Ionicons
                              name="close-circle"
                              size={16}
                              color="#b91c1c"
                            />
                          )}
                        </View>
                      );
                    })}
                  </View>
                ) : (
                  <Text style={styles.fallbackMeta}>
                    Your: {item.selectedOptionText ?? "None"} | Key:{" "}
                    {item.correctOptionText ?? `(${item.correctOption + 1})`}
                  </Text>
                )}
              </View>
            );
          })}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const baseStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc" },
  header: {
    backgroundColor: "#1e1b4b",
    paddingHorizontal: 18,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 19, fontWeight: "bold", color: "#ffffff" },
  headerSubtitle: { fontSize: 12, color: "#94a3b8", marginTop: 2 },
  emptyWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 10,
  },
  emptyIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: "#fef3c7",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: { fontSize: 18, fontWeight: "bold", color: "#1e293b" },
  emptySubtitle: {
    fontSize: 13,
    color: "#64748b",
    textAlign: "center",
    lineHeight: 19,
  },
  emptyBtn: {
    marginTop: 8,
    backgroundColor: "#2563eb",
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 12,
  },
  emptyBtnText: { color: "#ffffff", fontWeight: "700", fontSize: 14 },
  content: { padding: 16, paddingBottom: 40, gap: 14 },
  filterRow: { gap: 8, paddingBottom: 4 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  chipActive: { backgroundColor: "#2563eb", borderColor: "#2563eb" },
  chipText: { fontSize: 12, fontWeight: "600", color: "#475569" },
  chipTextActive: { color: "#ffffff" },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 14,
    gap: 10,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  yearBadge: {
    backgroundColor: "#eff6ff",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  yearBadgeText: { fontSize: 11, fontWeight: "700", color: "#2563eb" },
  qTitle: { fontSize: 13, fontWeight: "700", color: "#1e293b" },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  statusText: { fontSize: 11, fontWeight: "700" },
  passageLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#475569",
    marginBottom: 4,
  },
  questionText: { fontSize: 14, lineHeight: 21, fontWeight: "500" },
  imageWrapper: {
    width: "100%",
    backgroundColor: "#ffffff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 8,
  },
  optionsList: { gap: 6 },
  optionItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    backgroundColor: "#f8fafc",
    gap: 8,
  },
  optionCorrect: {
    backgroundColor: "#dcfce7",
    borderColor: "#bbf7d0",
  },
  optionWrong: {
    backgroundColor: "#fee2e2",
    borderColor: "#fecaca",
  },
  optionText: { fontSize: 13, color: "#334155", flex: 1 },
  fallbackMeta: { fontSize: 13, color: "#64748b" },
});
