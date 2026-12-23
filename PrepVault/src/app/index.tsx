import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import BottomNav from "../components/BottomNav";
import { usePremiumAccess } from "../context/PremiumAccessContext";
import { useTheme } from "../context/ThemeContext";
import { supabase } from "../lib/supabase";

export default function HomeScreen() {
  const router = useRouter();
  const { status } = usePremiumAccess();
  const { colors, isDark, toggleTheme } = useTheme();
  const isPaid = status === "paid";
  const [userName, setUserName] = useState<string>("user");

  // Days until next March 2 (CUET PG SCQP09 target date)
  const daysToExam = (() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let target = new Date(now.getFullYear(), 2, 2); // March = month index 2
    if (target.getTime() < today.getTime()) {
      target = new Date(now.getFullYear() + 1, 2, 2);
    }
    const diffMs = target.getTime() - today.getTime();
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  })();

  useEffect(() => {
    async function fetchUserData() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) return;

        // Fetch user profile name
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("id", user.id)
          .single();

        if (profile?.full_name) {
          setUserName(profile.full_name.split(" ")[0]);
        } else if (user.user_metadata?.full_name) {
          setUserName(user.user_metadata.full_name.split(" ")[0]);
        }
      } catch (error) {
        console.error("Error fetching user data:", error);
      }
    }
    fetchUserData();
  }, []);

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={["top"]}
    >
      {/* Top Header */}
      <View
        style={[styles.headerContainer, { backgroundColor: colors.headerBg }]}
      >
        <View
          style={[styles.headerTopRow, { justifyContent: "space-between" }]}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View style={styles.logoBadge}>
              <Text style={styles.logoIcon}>P</Text>
            </View>
            <Text style={styles.headerTitle}>PrepVault</Text>
            {isPaid && (
              <View style={styles.proPill}>
                <Ionicons name="sparkles" size={11} color="#fbbf24" />
                <Text style={styles.proPillText}>PRO</Text>
              </View>
            )}
          </View>
          <Pressable
            onPress={toggleTheme}
            hitSlop={10}
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: "rgba(255,255,255,0.12)",
              alignItems: "center",
              justifyContent: "center",
            }}
            accessibilityLabel={
              isDark ? "Switch to light mode" : "Switch to dark mode"
            }
          >
            <Ionicons
              name={isDark ? "sunny-outline" : "moon-outline"}
              size={19}
              color="#fbbf24"
            />
          </Pressable>
        </View>
        <Text style={styles.headerSubtitle}>
          CUET PG Computer Science (SCQP09)
        </Text>
        <Text style={styles.welcomeText}>Hello, {userName}</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.main}>
          {/* Compact Countdown Banner to 2 March */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              backgroundColor: isDark ? "#172554" : "#eff6ff",
              borderColor: isDark ? "#1d4ed8" : "#bfdbfe",
              borderWidth: 1,
              borderRadius: 12,
              paddingHorizontal: 14,
              paddingVertical: 10,
            }}
          >
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
            >
              <Ionicons
                name="calendar-outline"
                size={16}
                color={isDark ? "#93c5fd" : "#2563eb"}
              />
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "700",
                  color: isDark ? "#dbeafe" : "#1e3a8a",
                }}
              >
                {daysToExam === 0
                  ? "Exam Day — CUET PG SCQP09!"
                  : `${daysToExam} ${daysToExam === 1 ? "day" : "days"} to CUET PG SCQP09`}
              </Text>
            </View>
            <View
              style={{
                backgroundColor: isDark ? "#1d4ed8" : "#2563eb",
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 8,
              }}
            >
              <Text
                style={{ color: "#ffffff", fontSize: 11, fontWeight: "700" }}
              >
                2 Mar
              </Text>
            </View>
          </View>

          {/* Unlock / Upgrade Banner Card (Shown only if not paid) */}
          {!isPaid && (
            <View
              style={[
                styles.upgradeCard,
                isDark && {
                  backgroundColor: "#271b05",
                  borderColor: "#78350f",
                },
              ]}
            >
              <View style={styles.upgradeTextContainer}>
                <Text style={[styles.upgradeTitle, { color: colors.text }]}>
                  Unlock everything
                </Text>
                <Text
                  style={[styles.upgradeSubtitle, { color: colors.textMuted }]}
                >
                  One payment. Includes papers and tests added later.
                </Text>
              </View>
              <View style={styles.priceRow}>
                <Text style={[styles.priceText, { color: colors.text }]}>
                  ₹99
                </Text>
                <Pressable
                  style={[
                    styles.unlockButton,
                    isDark && { backgroundColor: "#2563eb" },
                  ]}
                  onPress={() => router.push("/upgrade" as any)}
                >
                  <Text style={styles.unlockButtonText}>Unlock</Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* ================= FREE SECTION ================= */}
          <View style={styles.categorySection}>
            <View style={styles.sectionHeaderContainer}>
              <Text
                style={[styles.sectionHeaderLabel, { color: colors.textMuted }]}
              >
                Free Resources
              </Text>
              <View style={styles.freeBadge}>
                <Text style={styles.freeBadgeText}>Free</Text>
              </View>
            </View>

            {/* Free Content Folder */}
            <Pressable
              style={styles.section}
              onPress={() => router.push("/free" as any)}
            >
              <View
                style={[
                  styles.folder,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={[styles.folderIconBox, styles.freeIconBox]}>
                  <Ionicons
                    name="folder-open-outline"
                    size={20}
                    color="#0284c7"
                  />
                </View>
                <Text style={[styles.folderName, { color: colors.text }]}>
                  Sample Papers & Notes
                </Text>
                <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
              </View>
            </Pressable>

            {/* Standalone Mock Test Screen (Directly to exam/instructions) */}
            <Pressable
              style={styles.section}
              onPress={() => router.push("/sample-test/instructions" as any)}
            >
              <View
                style={[
                  styles.folder,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={[styles.folderIconBox, styles.sampleIconBox]}>
                  <Ionicons name="create-outline" size={20} color="#16a34a" />
                </View>
                <Text style={[styles.folderName, { color: colors.text }]}>
                  Free Mock Test 1
                </Text>
                <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
              </View>
            </Pressable>

            {/* 30-Question Free Mock Test */}
            <Pressable
              style={styles.section}
              onPress={() =>
                router.push({
                  pathname: "/sample-test/instructions" as any,
                  params: { set: "30" },
                })
              }
            >
              <View
                style={[
                  styles.folder,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={[styles.folderIconBox, styles.sampleIconBox]}>
                  <Ionicons name="flash-outline" size={20} color="#16a34a" />
                </View>
                <Text style={[styles.folderName, { color: colors.text }]}>
                  Free Mock Test 2
                </Text>
                <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
              </View>
            </Pressable>
          </View>

          {/* ================= PREMIUM SECTION ================= */}
          <View style={styles.categorySection}>
            <View style={styles.sectionHeaderContainer}>
              <Text
                style={[styles.sectionHeaderLabel, { color: colors.textMuted }]}
              >
                Premium Vault
              </Text>
              <View style={styles.premiumBadge}>
                <Text style={styles.premiumBadgeText}>Premium</Text>
              </View>
            </View>

            {/* Container for the 3 Premium Folders with Optional Lock Overlay */}
            <View style={styles.lockedContainer}>
              {!isPaid && (
                <Pressable
                  style={[
                    styles.lockOverlay,
                    {
                      backgroundColor: isDark
                        ? "rgba(15, 23, 42, 0.58)"
                        : "rgba(248, 250, 252, 0.62)",
                      borderColor: isDark
                        ? "rgba(148, 163, 184, 0.22)"
                        : "rgba(255, 255, 255, 0.85)",
                    },
                  ]}
                  onPress={() => router.push("/upgrade" as any)}
                >
                  <View
                    style={[
                      styles.lockIconBox,
                      {
                        backgroundColor: isDark
                          ? "rgba(30, 41, 59, 0.94)"
                          : "rgba(255, 255, 255, 0.94)",
                        borderColor: isDark ? "#334155" : "#e2e8f0",
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.lockCircle,
                        {
                          backgroundColor: isDark ? "#451a03" : "#fef3c7",
                        },
                      ]}
                    >
                      <Ionicons
                        name="lock-closed"
                        size={20}
                        color={isDark ? "#fbbf24" : "#d97706"}
                      />
                    </View>
                    <Text
                      style={[styles.lockOverlayText, { color: colors.text }]}
                    >
                      Unlock Premium Vault
                    </Text>
                    <Text
                      style={[
                        styles.lockOverlaySubtext,
                        { color: colors.textMuted },
                      ]}
                    >
                      5 PYQ Years • Topicwise • 6 Full Mocks
                    </Text>
                    <View style={styles.lockCtaPill}>
                      <Text style={styles.lockCtaPillText}>
                        Unlock for ₹99 →
                      </Text>
                    </View>
                  </View>
                </Pressable>
              )}

              <View
                style={[
                  styles.lockedContentWrapper,
                  !isPaid && styles.dimmedSection,
                ]}
              >
                {/* 1. PYQ Papers Bank */}
                <Pressable
                  style={styles.section}
                  onPress={() => router.push("/pyq" as any)}
                >
                  <View
                    style={[
                      styles.folder,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.folderIconBox}>
                      <Ionicons
                        name="documents-outline"
                        size={20}
                        color="#2563eb"
                      />
                    </View>
                    <Text style={[styles.folderName, { color: colors.text }]}>
                      All PYQ Papers (2022–2026)
                    </Text>
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color="#94a3b8"
                    />
                  </View>
                </Pressable>

                {/* 2. Topicwise PYQs */}
                <Pressable
                  style={styles.section}
                  onPress={() => router.push("/topicwise" as any)}
                >
                  <View
                    style={[
                      styles.folder,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.folderIconBox}>
                      <Ionicons
                        name="layers-outline"
                        size={20}
                        color="#2563eb"
                      />
                    </View>
                    <Text style={[styles.folderName, { color: colors.text }]}>
                      Maths, Computer, Reasoning
                    </Text>
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color="#94a3b8"
                    />
                  </View>
                </Pressable>

                {/* 3. CBT Mock Tests */}
                <Pressable
                  style={styles.section}
                  onPress={() => router.push("/mocktest" as any)}
                >
                  <View
                    style={[
                      styles.folder,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.folderIconBox}>
                      <Ionicons
                        name="timer-outline"
                        size={20}
                        color="#2563eb"
                      />
                    </View>
                    <Text style={[styles.folderName, { color: colors.text }]}>
                      Full-Length Mock Tests
                    </Text>
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color="#94a3b8"
                    />
                  </View>
                </Pressable>

                {/* 4. Randomize Mock Test (75 Q) */}
                <Pressable
                  style={styles.section}
                  onPress={() => router.push("/mocktest/custom" as any)}
                >
                  <View
                    style={[
                      styles.folder,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.folderIconBox}>
                      <Ionicons name="shuffle" size={20} color="#2563eb" />
                    </View>
                    <Text style={[styles.folderName, { color: colors.text }]}>
                      Randomize Mock Test (75 Q)
                    </Text>
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color="#94a3b8"
                    />
                  </View>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      <BottomNav active="home" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc" },
  headerContainer: {
    backgroundColor: "#1e1b4b",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 6,
  },
  logoBadge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: "#2563eb",
    justifyContent: "center",
    alignItems: "center",
  },
  logoIcon: { color: "#ffffff", fontSize: 18, fontWeight: "bold" },
  headerTitle: { fontSize: 22, fontWeight: "bold", color: "#ffffff" },
  proPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255, 255, 255, 0.14)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  proPillText: {
    color: "#fbbf24",
    fontSize: 11,
    fontWeight: "bold",
    letterSpacing: 0.6,
  },
  headerSubtitle: { fontSize: 13, color: "#94a3b8", marginBottom: 10 },
  welcomeText: { fontSize: 15, fontWeight: "600", color: "#e2e8f0" },
  content: { padding: 20, paddingBottom: 100 },
  main: { width: "100%", maxWidth: 600, gap: 20, alignSelf: "center" },
  upgradeCard: {
    backgroundColor: "#fffbeb",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#fde68a",
    padding: 18,
    gap: 16,
  },
  upgradeTextContainer: { gap: 4 },
  upgradeTitle: { fontSize: 18, fontWeight: "bold", color: "#1e293b" },
  upgradeSubtitle: { fontSize: 13, color: "#64748b", lineHeight: 18 },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
  },
  priceText: { fontSize: 26, fontWeight: "bold", color: "#1e293b" },
  unlockButton: {
    backgroundColor: "#1e1b4b",
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 10,
  },
  unlockButtonText: { color: "#ffffff", fontSize: 15, fontWeight: "bold" },
  categorySection: { gap: 12 },
  sectionHeaderContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
  },
  sectionHeaderLabel: { fontSize: 15, fontWeight: "bold", color: "#475569" },
  freeBadge: {
    backgroundColor: "#f1f5f9",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#cbd5e1",
  },
  freeBadgeText: { fontSize: 12, fontWeight: "600", color: "#475569" },
  premiumBadge: {
    backgroundColor: "#eff6ff",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#bfdbfe",
  },
  premiumBadgeText: { fontSize: 12, fontWeight: "600", color: "#2563eb" },
  lockedContainer: {
    position: "relative",
  },
  lockedContentWrapper: {
    gap: 16,
  },
  dimmedSection: {
    opacity: 0.42, // Soft preview of locked content underneath
  },
  lockOverlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 10,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
  },
  lockIconBox: {
    alignItems: "center",
    gap: 6,
    paddingVertical: 18,
    paddingHorizontal: 24,
    borderRadius: 18,
    borderWidth: 1,
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 6,
  },
  lockCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 2,
  },
  lockOverlayText: {
    fontWeight: "700",
    fontSize: 15,
  },
  lockOverlaySubtext: {
    fontSize: 12,
    textAlign: "center",
  },
  lockCtaPill: {
    marginTop: 6,
    backgroundColor: "#2563eb",
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
  },
  lockCtaPillText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "700",
  },
  section: { gap: 10 },
  heading: { fontSize: 18, fontWeight: "bold", color: "#1e293b" },
  folder: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    gap: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  folderIconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "#eff6ff",
    justifyContent: "center",
    alignItems: "center",
  },
  freeIconBox: { backgroundColor: "#e0f2fe" },
  sampleIconBox: { backgroundColor: "#dcfce7" },
  folderName: { flex: 1, fontSize: 14, fontWeight: "600", color: "#334155" },
  bottomNav: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 65,
    backgroundColor: "#ffffff",
    flexDirection: "row",
    justifyContent: "space-around",
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
    paddingVertical: 8,
    elevation: 8,
  },
  navItem: { flex: 1, alignItems: "center", justifyContent: "center", gap: 3 },
  navText: { fontSize: 12, color: "#64748b", fontWeight: "500" },
  navTextActive: { color: "#2563eb", fontWeight: "600" },
});
