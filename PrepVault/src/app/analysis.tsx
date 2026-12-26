import Ionicons from "@expo/vector-icons/Ionicons";
import { usePremiumAccess } from "../context/PremiumAccessContext";
import { useTheme, useThemedStyles } from "../context/ThemeContext";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import BottomNav from "../components/BottomNav";
import ZoomableQuestionImage from "../components/ZoomableQuestionImage";
import { FREE_TEST_30_DATA } from "../constants/freeTest30Data";
import {
  MOCK_TESTS_BY_YEAR,
  type MockQuestion,
  type MockTestYear,
} from "../constants/mockTestData";
import {
  buildBookmarkKey,
  getBookmarks,
  toggleBookmark,
} from "../lib/bookmarks";
import {
  deleteMockAttempt,
  getMockAttempts,
  type MockAttemptRecord,
  type MockSection,
} from "../lib/mockAnalysis";

type QuestionFilter = "all" | "correct" | "incorrect" | "unattempted";

const OPTION_LABELS = ["(1)", "(2)", "(3)", "(4)"];

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs}s`;
}

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function TestsAnalysisScreen() {
  const styles = useThemedStyles(baseStyles);
  const { colors } = useTheme();
  const { status } = usePremiumAccess();
  const isPaid = status === "paid";
  const router = useRouter();
  const params = useLocalSearchParams<{ attemptId?: string }>();
  const [attempts, setAttempts] = useState<MockAttemptRecord[]>([]);
  const [selectedAttempt, setSelectedAttempt] =
    useState<MockAttemptRecord | null>(null);
  const [questionFilter, setQuestionFilter] = useState<QuestionFilter>("all");
  const [bookmarkKeys, setBookmarkKeys] = useState<Set<string>>(new Set());
  const [expandedQuestionNum, setExpandedQuestionNum] = useState<number | null>(
    null,
  );

  function resolveFullQuestion(
    attempt: MockAttemptRecord,
    questionNumber: number,
  ): MockQuestion | null {
    if (attempt.year === "Sample") {
      return (
        MOCK_TESTS_BY_YEAR["2026_B"].questions.find(
          (mq) => mq.questionNumber === questionNumber,
        ) ?? null
      );
    }
    if (attempt.year === "Free 30") {
      return (
        FREE_TEST_30_DATA.questions.find(
          (mq) => mq.questionNumber === questionNumber,
        ) ?? null
      );
    }
    if (attempt.year in MOCK_TESTS_BY_YEAR) {
      return (
        MOCK_TESTS_BY_YEAR[attempt.year as MockTestYear].questions.find(
          (mq) => mq.questionNumber === questionNumber,
        ) ?? null
      );
    }
    return null;
  }

  useFocusEffect(
    useCallback(() => {
      let active = true;
      async function load() {
        const [list, savedBookmarks] = await Promise.all([
          getMockAttempts(),
          getBookmarks(),
        ]);
        if (!active) return;
        setAttempts(list);
        setBookmarkKeys(new Set(savedBookmarks.map((b) => b.key)));
        if (isPaid && params.attemptId) {
          const match = list.find((a) => a.id === params.attemptId);
          if (match) {
            setSelectedAttempt(match);
          }
        } else if (!isPaid) {
          setSelectedAttempt(null);
        }
      }
      load();
      return () => {
        active = false;
      };
    }, [isPaid, params.attemptId]),
  );

  useEffect(() => {
    if (!isPaid && selectedAttempt !== null) {
      setSelectedAttempt(null);
    }
  }, [isPaid, selectedAttempt]);

  async function handleToggleBookmark(
    attempt: MockAttemptRecord,
    q: MockAttemptRecord["questionResults"][number],
  ) {
    const { list } = await toggleBookmark({
      testType: attempt.testType,
      year: attempt.year,
      questionNumber: q.questionNumber,
      section: q.section,
      selectedOption: q.selectedOption,
      correctOption: q.correctOption,
      selectedOptionText: q.selectedOptionText,
      correctOptionText: q.correctOptionText,
      isCorrect: q.isCorrect,
    });
    setBookmarkKeys(new Set(list.map((b) => b.key)));
  }

  const aggregate = useMemo(() => {
    if (attempts.length === 0) return null;

    let totalCorrect = 0;
    let totalIncorrect = 0;
    let totalQuestions = 0;
    let bestPct = -Infinity;

    const sections: Record<
      MockSection,
      { correct: number; incorrect: number; total: number }
    > = {
      Maths: { correct: 0, incorrect: 0, total: 0 },
      Computer: { correct: 0, incorrect: 0, total: 0 },
      Reasoning: { correct: 0, incorrect: 0, total: 0 },
    };

    attempts.forEach((a) => {
      totalCorrect += a.correctCount;
      totalIncorrect += a.incorrectCount;
      totalQuestions += a.totalQuestions;
      const pct =
        a.maxScore > 0 ? Math.round((a.score / a.maxScore) * 100) : 0;
      if (pct > bestPct) bestPct = pct;

      a.sectionStats.forEach((s) => {
        sections[s.section].correct += s.correct;
        sections[s.section].incorrect += s.incorrect;
        sections[s.section].total += s.total;
      });
    });

    const attempted = totalCorrect + totalIncorrect;
    const overallAccuracy =
      attempted > 0 ? Math.round((totalCorrect / attempted) * 100) : 0;

    return {
      totalAttempts: attempts.length,
      bestPct: Math.max(0, bestPct),
      overallAccuracy,
      totalQuestions,
      sections: (["Maths", "Computer", "Reasoning"] as MockSection[]).map(
        (sec) => {
          const data = sections[sec];
          const secAttempted = data.correct + data.incorrect;
          return {
            section: sec,
            correct: data.correct,
            total: data.total,
            accuracy:
              secAttempted > 0
                ? Math.round((data.correct / secAttempted) * 100)
                : 0,
          };
        },
      ),
    };
  }, [attempts]);

  const filteredQuestions = useMemo(() => {
    if (!selectedAttempt) return [];
    return selectedAttempt.questionResults.filter((q) => {
      if (questionFilter === "correct") return q.isCorrect;
      if (questionFilter === "incorrect")
        return q.selectedOption !== null && !q.isCorrect;
      if (questionFilter === "unattempted") return q.selectedOption === null;
      return true;
    });
  }, [selectedAttempt, questionFilter]);

  function confirmDelete(attempt: MockAttemptRecord) {
    Alert.alert(
      "Delete Analysis",
      `Remove the analysis for "${attempt.title}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            const updated = await deleteMockAttempt(attempt.id);
            setAttempts(updated);
            if (selectedAttempt?.id === attempt.id) {
              setSelectedAttempt(null);
            }
          },
        },
      ],
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Tests Analysis</Text>
            <Text style={styles.headerSubtitle}>
              Complete breakdown of your mock test attempts
            </Text>
          </View>
          {isPaid && (
            <Pressable
              onPress={() => router.push("/bookmarks" as any)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                backgroundColor: "rgba(255,255,255,0.14)",
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 20,
              }}
            >
              <Ionicons name="bookmark" size={15} color="#fbbf24" />
              <Text style={{ color: "#ffffff", fontSize: 12, fontWeight: "700" }}>
                Saved ({bookmarkKeys.size})
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.main}>
          {!isPaid ? (
            <View style={styles.emptyCard}>
              <View
                style={[styles.emptyIconBox, { backgroundColor: "#fef3c7" }]}
              >
                <Ionicons name="lock-closed" size={32} color="#d97706" />
              </View>
              <Text style={styles.emptyTitle}>Premium Analysis Locked</Text>
              <Text style={styles.emptySubtitle}>
                Upgrade to PrepVault Premium to unlock complete Tests Analysis,
                section-wise accuracy breakdowns, question-by-question reviews,
                and bookmarks.
              </Text>
              <Pressable
                style={styles.emptyButton}
                onPress={() => router.push("/upgrade" as any)}
              >
                <Text style={styles.emptyButtonText}>
                  Upgrade to Premium
                </Text>
              </Pressable>
            </View>
          ) : attempts.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconBox}>
                <Ionicons
                  name="stats-chart-outline"
                  size={34}
                  color="#2563eb"
                />
              </View>
              <Text style={styles.emptyTitle}>No Mock Attempts Yet</Text>
              <Text style={styles.emptySubtitle}>
                Complete any full-length mock test or the 25-question free
                sample test to see section-wise and question-by-question
                analysis here.
              </Text>
              <Pressable
                style={styles.emptyButton}
                onPress={() => router.push("/sample-test/instructions" as any)}
              >
                <Text style={styles.emptyButtonText}>
                  Take Free Sample Test
                </Text>
              </Pressable>
            </View>
          ) : (
            <>
              {aggregate && (
                <View style={styles.summaryCard}>
                  <Text style={styles.cardHeading}>Overall Performance</Text>
                  <View style={styles.kpiRow}>
                    <View style={styles.kpiBox}>
                      <Text style={styles.kpiValue}>
                        {aggregate.totalAttempts}
                      </Text>
                      <Text style={styles.kpiLabel}>Attempts</Text>
                    </View>
                    <View style={styles.kpiBox}>
                      <Text style={styles.kpiValue}>
                        {aggregate.overallAccuracy}%
                      </Text>
                      <Text style={styles.kpiLabel}>Accuracy</Text>
                    </View>
                    <View style={styles.kpiBox}>
                      <Text style={styles.kpiValue}>{aggregate.bestPct}%</Text>
                      <Text style={styles.kpiLabel}>Best Score</Text>
                    </View>
                  </View>

                  <View style={styles.sectionBars}>
                    {aggregate.sections.map((sec) => (
                      <View key={sec.section} style={styles.barRow}>
                        <View style={styles.barHeader}>
                          <Text style={styles.barLabel}>{sec.section}</Text>
                          <Text style={styles.barMeta}>
                            {sec.correct}/{sec.total} correct ({sec.accuracy}%)
                          </Text>
                        </View>
                        <View style={styles.barTrack}>
                          <View
                            style={[
                              styles.barFill,
                              { width: `${sec.accuracy}%` },
                            ]}
                          />
                        </View>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              <Text style={styles.listHeading}>
                Attempted Mocks ({attempts.length})
              </Text>

              {attempts.map((attempt) => (
                <Pressable
                  key={attempt.id}
                  style={({ pressed }) => [
                    styles.attemptCard,
                    pressed && styles.attemptCardPressed,
                  ]}
                  onPress={() => {
                    setQuestionFilter("all");
                    setSelectedAttempt(attempt);
                  }}
                >
                  <View style={styles.attemptTopRow}>
                    <View style={styles.yearBadge}>
                      <Text style={styles.yearBadgeText}>{attempt.year}</Text>
                    </View>
                    <View style={styles.attemptTitleGroup}>
                      <Text style={styles.attemptTitle} numberOfLines={1}>
                        {attempt.title}
                      </Text>
                      <Text style={styles.attemptDate}>
                        {formatDate(attempt.completedAt)} •{" "}
                        {formatDuration(attempt.durationSecondsUsed)}
                      </Text>
                    </View>
                    <Pressable
                      hitSlop={10}
                      onPress={() => confirmDelete(attempt)}
                      style={styles.deleteBtn}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={18}
                        color="#dc2626"
                      />
                    </Pressable>
                  </View>

                  <View style={styles.attemptStatsRow}>
                    <View style={styles.statPill}>
                      <Text style={styles.statPillLabel}>Score</Text>
                      <Text style={styles.statPillValue}>
                        {attempt.score}/{attempt.maxScore}
                      </Text>
                    </View>
                    <View style={styles.statPill}>
                      <Text style={styles.statPillLabel}>Accuracy</Text>
                      <Text style={styles.statPillValue}>
                        {attempt.accuracy}%
                      </Text>
                    </View>
                    <View style={styles.statPill}>
                      <Text style={styles.statPillLabel}>Correct</Text>
                      <Text style={[styles.statPillValue, { color: "#15803d" }]}>
                        {attempt.correctCount}
                      </Text>
                    </View>
                    <View style={styles.statPill}>
                      <Text style={styles.statPillLabel}>Wrong</Text>
                      <Text style={[styles.statPillValue, { color: "#b91c1c" }]}>
                        {attempt.incorrectCount}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.attemptFooter}>
                    <Text style={styles.viewDetailsText}>
                      Tap for complete section & question analysis
                    </Text>
                    <Ionicons
                      name="chevron-forward"
                      size={16}
                      color="#2563eb"
                    />
                  </View>
                </Pressable>
              ))}
            </>
          )}
        </View>
      </ScrollView>

      {/* Complete Attempt Analysis Modal */}
      <Modal
        visible={isPaid && selectedAttempt !== null}
        animationType="slide"
        onRequestClose={() => setSelectedAttempt(null)}
      >
        {isPaid && selectedAttempt && (
          <SafeAreaView
            style={[styles.modalContainer, { backgroundColor: colors.headerBg }]}
            edges={["top"]}
          >
            <View style={styles.modalHeader}>
              <Pressable
                onPress={() => setSelectedAttempt(null)}
                style={styles.modalBackBtn}
              >
                <Ionicons name="arrow-back" size={22} color="#ffffff" />
              </Pressable>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle} numberOfLines={1}>
                  {selectedAttempt.title}
                </Text>
                <Text style={styles.modalSubtitle}>
                  {formatDate(selectedAttempt.completedAt)}
                </Text>
              </View>
              <Pressable
                onPress={() => confirmDelete(selectedAttempt)}
                style={styles.modalDeleteBtn}
              >
                <Ionicons name="trash-outline" size={20} color="#fecaca" />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.modalContent}>
              <View style={styles.scoreBanner}>
                <View>
                  <Text style={styles.scoreBannerLabel}>Total Score</Text>
                  <Text style={styles.scoreBannerValue}>
                    {selectedAttempt.score}{" "}
                    <Text style={styles.scoreBannerMax}>
                      / {selectedAttempt.maxScore}
                    </Text>
                  </Text>
                </View>
                <View style={styles.scoreBannerRight}>
                  <Text style={styles.bannerMeta}>
                    Accuracy: {selectedAttempt.accuracy}%
                  </Text>
                  <Text style={styles.bannerMeta}>
                    Time: {formatDuration(selectedAttempt.durationSecondsUsed)}
                  </Text>
                </View>
              </View>

              <View style={styles.breakdownRow}>
                <View
                  style={[styles.breakdownBox, { backgroundColor: "#dcfce7" }]}
                >
                  <Text style={[styles.breakdownNum, { color: "#166534" }]}>
                    {selectedAttempt.correctCount}
                  </Text>
                  <Text style={styles.breakdownLabel}>Correct (+4)</Text>
                </View>
                <View
                  style={[styles.breakdownBox, { backgroundColor: "#fee2e2" }]}
                >
                  <Text style={[styles.breakdownNum, { color: "#991b1b" }]}>
                    {selectedAttempt.incorrectCount}
                  </Text>
                  <Text style={styles.breakdownLabel}>Incorrect (-1)</Text>
                </View>
                <View
                  style={[styles.breakdownBox, { backgroundColor: "#f1f5f9" }]}
                >
                  <Text style={[styles.breakdownNum, { color: "#334155" }]}>
                    {selectedAttempt.unattemptedCount}
                  </Text>
                  <Text style={styles.breakdownLabel}>Skipped (0)</Text>
                </View>
              </View>

              {/* Section-wise Breakdown */}
              <View style={styles.detailCard}>
                <Text style={styles.cardHeading}>Section-Wise Analysis</Text>
                {selectedAttempt.sectionStats.map((sec) => (
                  <View key={sec.section} style={styles.sectionDetailRow}>
                    <View style={styles.barHeader}>
                      <Text style={styles.barLabel}>{sec.section}</Text>
                      <Text style={styles.barMeta}>
                        Score: {sec.score}/{sec.maxScore} • {sec.accuracy}% acc
                      </Text>
                    </View>
                    <View style={styles.barTrack}>
                      <View
                        style={[styles.barFill, { width: `${sec.accuracy}%` }]}
                      />
                    </View>
                    <Text style={styles.sectionSubCounts}>
                      ✓ {sec.correct} Correct   ✗ {sec.incorrect} Wrong   –{" "}
                      {sec.unattempted} Skipped
                    </Text>
                  </View>
                ))}
              </View>

              {/* Question-by-Question Review */}
              <View style={styles.detailCard}>
                <Text style={styles.cardHeading}>
                  Question-Wise Breakdown ({filteredQuestions.length})
                </Text>

                <View style={styles.filterRow}>
                  {(
                    [
                      { key: "all", label: "All" },
                      { key: "incorrect", label: "Wrong" },
                      { key: "correct", label: "Correct" },
                      { key: "unattempted", label: "Skipped" },
                    ] as const
                  ).map((f) => (
                    <Pressable
                      key={f.key}
                      style={[
                        styles.filterChip,
                        questionFilter === f.key && styles.filterChipActive,
                      ]}
                      onPress={() => setQuestionFilter(f.key)}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          questionFilter === f.key &&
                            styles.filterChipTextActive,
                        ]}
                      >
                        {f.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <View style={styles.qList}>
                  {filteredQuestions.map((q) => {
                    const statusColor =
                      q.selectedOption === null
                        ? "#64748b"
                        : q.isCorrect
                          ? "#15803d"
                          : "#b91c1c";
                    const statusBg =
                      q.selectedOption === null
                        ? "#f1f5f9"
                        : q.isCorrect
                          ? "#dcfce7"
                          : "#fee2e2";
                    const statusText =
                      q.selectedOption === null
                        ? "Skipped"
                        : q.isCorrect
                          ? "+4"
                          : "-1";

                    const bKey = buildBookmarkKey(
                      selectedAttempt.testType,
                      selectedAttempt.year,
                      q.questionNumber,
                    );
                    const isBookmarked = bookmarkKeys.has(bKey);
                    const isExpanded = expandedQuestionNum === q.questionNumber;
                    const fullQuestion = resolveFullQuestion(
                      selectedAttempt,
                      q.questionNumber,
                    );

                    return (
                      <View
                        key={q.questionNumber}
                        style={[
                          styles.qRow,
                          { flexDirection: "column", alignItems: "stretch" },
                        ]}
                      >
                        <Pressable
                          onPress={() =>
                            setExpandedQuestionNum(
                              isExpanded ? null : q.questionNumber,
                            )
                          }
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 10,
                          }}
                        >
                          <View style={styles.qLeft}>
                            <Text style={styles.qNum}>
                              Q.{q.questionNumber} • {q.section}
                            </Text>
                            <Text style={styles.qOptions}>
                              Your:{" "}
                              {q.selectedOption !== null
                                ? (q.selectedOptionText ??
                                  OPTION_LABELS[q.selectedOption])
                                : "None"}{" "}
                              | Key:{" "}
                              {q.correctOptionText ??
                                OPTION_LABELS[q.correctOption]}
                            </Text>
                            {fullQuestion && (
                              <Text
                                style={{
                                  fontSize: 11,
                                  color: "#2563eb",
                                  fontWeight: "600",
                                  marginTop: 2,
                                }}
                              >
                                {isExpanded
                                  ? "Tap to hide question"
                                  : "Tap to view full question"}
                              </Text>
                            )}
                          </View>
                          <View
                            style={{
                              flexDirection: "row",
                              alignItems: "center",
                              gap: 8,
                            }}
                          >
                            <Pressable
                              onPress={() =>
                                handleToggleBookmark(selectedAttempt, q)
                              }
                              hitSlop={8}
                              style={{ padding: 4 }}
                              accessibilityLabel={
                                isBookmarked
                                  ? "Remove bookmark"
                                  : "Bookmark question"
                              }
                            >
                              <Ionicons
                                name={
                                  isBookmarked ? "bookmark" : "bookmark-outline"
                                }
                                size={20}
                                color={isBookmarked ? "#f59e0b" : "#94a3b8"}
                              />
                            </Pressable>
                            <View
                              style={[
                                styles.qBadge,
                                { backgroundColor: statusBg },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.qBadgeText,
                                  { color: statusColor },
                                ]}
                              >
                                {statusText}
                              </Text>
                            </View>
                          </View>
                        </Pressable>

                        {isExpanded && fullQuestion && (
                          <View
                            style={{
                              marginTop: 10,
                              backgroundColor: "#ffffff",
                              borderRadius: 10,
                              borderWidth: 1,
                              borderColor: "#e2e8f0",
                              padding: 10,
                              gap: 8,
                            }}
                          >
                            {fullQuestion.passageImageSource && (
                              <ZoomableQuestionImage
                                source={fullQuestion.passageImageSource}
                                fallbackAspectRatio={1.1}
                              />
                            )}
                            {fullQuestion.questionText ? (
                              <Text
                                style={{
                                  fontSize: 14,
                                  lineHeight: 21,
                                  color: "#1e293b",
                                }}
                              >
                                {fullQuestion.questionText}
                              </Text>
                            ) : null}
                            {fullQuestion.imageSource ? (
                              <ZoomableQuestionImage
                                source={fullQuestion.imageSource}
                                fallbackAspectRatio={1.8}
                              />
                            ) : null}
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              </View>
            </ScrollView>
          </SafeAreaView>
        )}
      </Modal>

      <BottomNav active="analysis" />
    </SafeAreaView>
  );
}

const baseStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc" },
  header: {
    backgroundColor: "#1e1b4b",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTitle: { fontSize: 22, fontWeight: "bold", color: "#ffffff" },
  headerSubtitle: { fontSize: 13, color: "#94a3b8", marginTop: 4 },
  content: { padding: 20, paddingBottom: 100 },
  main: { width: "100%", maxWidth: 600, gap: 16, alignSelf: "center" },
  emptyCard: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 28,
    alignItems: "center",
    gap: 12,
    marginTop: 12,
  },
  emptyIconBox: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#eff6ff",
    justifyContent: "center",
    alignItems: "center",
  },
  emptyTitle: { fontSize: 18, fontWeight: "bold", color: "#1e293b" },
  emptySubtitle: {
    fontSize: 14,
    color: "#64748b",
    textAlign: "center",
    lineHeight: 20,
  },
  emptyButton: {
    backgroundColor: "#2563eb",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    marginTop: 6,
  },
  emptyButtonText: { color: "#ffffff", fontSize: 14, fontWeight: "bold" },
  summaryCard: {
    backgroundColor: "#ffffff",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 18,
    gap: 16,
    elevation: 2,
  },
  cardHeading: { fontSize: 16, fontWeight: "bold", color: "#1e293b" },
  kpiRow: { flexDirection: "row", gap: 10 },
  kpiBox: {
    flex: 1,
    backgroundColor: "#f8fafc",
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  kpiValue: { fontSize: 20, fontWeight: "bold", color: "#1e1b4b" },
  kpiLabel: { fontSize: 12, color: "#64748b", marginTop: 2 },
  sectionBars: { gap: 12 },
  barRow: { gap: 5 },
  barHeader: { flexDirection: "row", justifyContent: "space-between" },
  barLabel: { fontSize: 13, fontWeight: "600", color: "#334155" },
  barMeta: { fontSize: 12, color: "#64748b" },
  barTrack: {
    height: 8,
    backgroundColor: "#e2e8f0",
    borderRadius: 4,
    overflow: "hidden",
  },
  barFill: { height: "100%", backgroundColor: "#2563eb", borderRadius: 4 },
  listHeading: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#475569",
    marginTop: 4,
  },
  attemptCard: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 16,
    gap: 12,
    elevation: 2,
  },
  attemptCardPressed: { opacity: 0.9, backgroundColor: "#f8fafc" },
  attemptTopRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  yearBadge: {
    backgroundColor: "#eff6ff",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  yearBadgeText: { fontSize: 12, fontWeight: "bold", color: "#2563eb" },
  attemptTitleGroup: { flex: 1, gap: 2 },
  attemptTitle: { fontSize: 15, fontWeight: "bold", color: "#1e293b" },
  attemptDate: { fontSize: 12, color: "#64748b" },
  deleteBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: "#fef2f2",
  },
  attemptStatsRow: { flexDirection: "row", gap: 8 },
  statPill: {
    flex: 1,
    backgroundColor: "#f8fafc",
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: "center",
  },
  statPillLabel: { fontSize: 11, color: "#64748b" },
  statPillValue: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#1e293b",
    marginTop: 2,
  },
  attemptFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    paddingTop: 10,
  },
  viewDetailsText: { fontSize: 12, fontWeight: "600", color: "#2563eb" },
  modalContainer: { flex: 1, backgroundColor: "#f8fafc" },
  modalHeader: {
    backgroundColor: "#1e1b4b",
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  modalBackBtn: { padding: 4 },
  modalTitle: { fontSize: 16, fontWeight: "bold", color: "#ffffff" },
  modalSubtitle: { fontSize: 12, color: "#cbd5e1" },
  modalDeleteBtn: { padding: 6 },
  modalContent: { padding: 16, gap: 16, paddingBottom: 40 },
  scoreBanner: {
    backgroundColor: "#1e1b4b",
    borderRadius: 16,
    padding: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  scoreBannerLabel: { fontSize: 12, color: "#cbd5e1", fontWeight: "600" },
  scoreBannerValue: { fontSize: 32, fontWeight: "bold", color: "#ffffff" },
  scoreBannerMax: { fontSize: 16, color: "#94a3b8", fontWeight: "600" },
  scoreBannerRight: { alignItems: "flex-end", gap: 4 },
  bannerMeta: { fontSize: 13, color: "#e2e8f0", fontWeight: "600" },
  breakdownRow: { flexDirection: "row", gap: 10 },
  breakdownBox: {
    flex: 1,
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
    gap: 2,
  },
  breakdownNum: { fontSize: 20, fontWeight: "bold" },
  breakdownLabel: { fontSize: 11, color: "#475569", fontWeight: "600" },
  detailCard: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 16,
    gap: 14,
  },
  sectionDetailRow: { gap: 6 },
  sectionSubCounts: { fontSize: 12, color: "#64748b" },
  filterRow: { flexDirection: "row", gap: 8 },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: "#f1f5f9",
  },
  filterChipActive: { backgroundColor: "#2563eb" },
  filterChipText: { fontSize: 12, fontWeight: "600", color: "#475569" },
  filterChipTextActive: { color: "#ffffff" },
  qList: { gap: 8 },
  qRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  qLeft: { flex: 1, gap: 2 },
  qNum: { fontSize: 13, fontWeight: "bold", color: "#1e293b" },
  qOptions: { fontSize: 12, color: "#64748b" },
  qBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  qBadgeText: { fontSize: 12, fontWeight: "bold" },
});
