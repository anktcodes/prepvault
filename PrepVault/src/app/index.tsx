import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { supabase } from "../lib/supabase";

export default function HomeScreen() {
  const router = useRouter();
  const [userName, setUserName] = useState<string>("user");
  const [isPaid, setIsPaid] = useState<boolean>(false);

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

        // Fetch payment access status
        const { data: access } = await supabase
          .from("user_access")
          .select("is_paid")
          .eq("user_id", user.id)
          .single();

        if (access) {
          setIsPaid(access.is_paid);
        }
      } catch (error) {
        console.error("Error fetching user data:", error);
      }
    }
    fetchUserData();
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Top Header */}
      <View style={styles.headerContainer}>
        <View style={styles.headerTopRow}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoIcon}>P</Text>
          </View>
          <Text style={styles.headerTitle}>PrepVault</Text>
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
          {/* Unlock / Upgrade Banner Card (Shown only if not paid) */}
          {!isPaid && (
            <View style={styles.upgradeCard}>
              <View style={styles.upgradeTextContainer}>
                <Text style={styles.upgradeTitle}>Unlock everything</Text>
                <Text style={styles.upgradeSubtitle}>
                  One payment. Includes papers and tests added later.
                </Text>
              </View>
              <View style={styles.priceRow}>
                <Text style={styles.priceText}>₹99</Text>
                <Pressable
                  style={styles.unlockButton}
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
              <Text style={styles.sectionHeaderLabel}>Free Resources</Text>
              <View style={styles.freeBadge}>
                <Text style={styles.freeBadgeText}>Free</Text>
              </View>
            </View>

            {/* Free Content Folder */}
            <Pressable
              style={styles.section}
              onPress={() => router.push("/pyq/2026" as any)} // Or route to your free content folder
            >
              <Text style={styles.heading}>Free Content</Text>
              <View style={styles.folder}>
                <Text style={styles.folderIcon}>📂</Text>
                <Text style={styles.folderName}>Sample Papers & Notes</Text>
              </View>
            </Pressable>

            {/* Standalone Mock Test Screen (Directly to exam/instructions) */}
            <Pressable
              style={styles.section}
              onPress={() => router.push("/sample-test/instructions" as any)}
            >
              <Text style={styles.heading}>Sample CBT Test</Text>
              <View style={styles.folder}>
                <Text style={styles.folderIcon}>📝</Text>
                <Text style={styles.folderName}>Take Direct Mock Test</Text>
              </View>
            </Pressable>
          </View>

          {/* ================= PREMIUM SECTION ================= */}
          <View style={styles.categorySection}>
            <View style={styles.sectionHeaderContainer}>
              <Text style={styles.sectionHeaderLabel}>Premium Vault</Text>
              <View style={styles.premiumBadge}>
                <Text style={styles.premiumBadgeText}>Premium</Text>
              </View>
            </View>

            {/* Container for the 3 Premium Folders with Optional Lock Overlay */}
            <View style={styles.lockedContainer}>
              {!isPaid && (
                <Pressable
                  style={styles.lockOverlay}
                  onPress={() => router.push("/upgrade" as any)}
                >
                  <View style={styles.lockIconBox}>
                    <Ionicons name="lock-closed" size={32} color="#ffffff" />
                    <Text style={styles.lockOverlayText}>
                      Tap to Unlock Premium
                    </Text>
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
                  <Text style={styles.heading}>PYQ Papers Bank</Text>
                  <View style={styles.folder}>
                    <Text style={styles.folderIcon}>📁</Text>
                    <Text style={styles.folderName}>
                      2026, 2025, 2024, 2023, 2022
                    </Text>
                  </View>
                </Pressable>

                {/* 2. Topicwise PYQs */}
                <Pressable
                  style={styles.section}
                  onPress={() => router.push("/topicwise" as any)}
                >
                  <Text style={styles.heading}>Topicwise PYQs</Text>
                  <View style={styles.folder}>
                    <Text style={styles.folderIcon}>📁</Text>
                    <Text style={styles.folderName}>
                      Maths, Computer, Reasoning
                    </Text>
                  </View>
                </Pressable>

                {/* 3. CBT Mock Tests */}
                <Pressable
                  style={styles.section}
                  onPress={() => router.push("/mocktest" as any)}
                >
                  <Text style={styles.heading}>CBT Mock Tests</Text>
                  <View style={styles.folder}>
                    <Text style={styles.folderIcon}>📝</Text>
                    <Text style={styles.folderName}>
                      Full-Length Mock Test Series
                    </Text>
                  </View>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Navigation Bar */}
      <View style={styles.bottomNav}>
        <Pressable style={styles.navItem} onPress={() => router.push("/")}>
          <Ionicons name="home" size={24} color="#2563eb" />
          <Text style={[styles.navText, styles.navTextActive]}>Home</Text>
        </Pressable>
        <Pressable
          style={styles.navItem}
          onPress={() => router.push("/profile")}
        >
          <Ionicons name="person-outline" size={24} color="#64748b" />
          <Text style={styles.navText}>Profile</Text>
        </Pressable>
        <Pressable
          style={styles.navItem}
          onPress={() => router.push("/support")}
        >
          <Ionicons name="help-circle-outline" size={24} color="#64748b" />
          <Text style={styles.navText}>Support</Text>
        </Pressable>
      </View>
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
    opacity: 0.3, // 30% opacity lock appearance
  },
  lockOverlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 10,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(30, 27, 75, 0.4)",
    borderRadius: 16,
  },
  lockIconBox: {
    alignItems: "center",
    gap: 8,
    backgroundColor: "#1e1b4b",
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 16,
    elevation: 4,
  },
  lockOverlayText: {
    color: "#ffffff",
    fontWeight: "bold",
    fontSize: 14,
  },
  section: { gap: 10 },
  heading: { fontSize: 18, fontWeight: "bold", color: "#1e293b" },
  folder: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    gap: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  folderIcon: { fontSize: 22 },
  folderName: { fontSize: 14, fontWeight: "600", color: "#334155" },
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
