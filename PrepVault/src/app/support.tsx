import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import BottomNav from "../components/BottomNav";
import { useThemedStyles } from "../context/ThemeContext";
import { supabase } from "../lib/supabase";

export default function SupportScreen() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmitQuery() {
    if (!title.trim() || !query.trim()) {
      Alert.alert(
        "Missing fields",
        "Please provide both a title and your query/feedback.",
      );
      return;
    }

    try {
      setLoading(true);
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        Alert.alert(
          "Authentication Error",
          "Your session has expired. Please sign out and sign in again.",
        );
        return;
      }

      const { error } = await supabase.from("queries").insert({
        user_id: user.id,
        email: user.email || "unknown@prepvault.com",
        title: title.trim(),
        query: query.trim(),
      });

      if (error) throw error;

      Alert.alert(
        "Success",
        "Your query has been submitted successfully! We will get back to you soon.",
      );
      setTitle("");
      setQuery("");
    } catch (error: any) {
      Alert.alert("Submission Error", error?.message || JSON.stringify(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Top Header */}
      <View style={styles.headerContainer}>
        <Text style={styles.headerTitle}>Help & Support</Text>
        <Text style={styles.headerSubtitle}>
          We are here to help you crack CUET PG
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.main}>
          {/* Quick Contact Card */}
          <View style={styles.card}>
            <Text style={styles.cardHeading}>Direct Assistance</Text>

            <Pressable
              style={styles.contactRow}
              onPress={() => Linking.openURL("https://t.me/+zx4FkpKXfc5jMjI9")}
            >
              <View style={[styles.iconCircle, { backgroundColor: "#eff6ff" }]}>
                <Ionicons name="paper-plane" size={20} color="#2563eb" />
              </View>
              <View style={styles.contactTextGroup}>
                <Text style={styles.contactLabel}>Telegram Community</Text>
                <Text style={styles.contactValue}>
                  Join our discussion group
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
            </Pressable>

            <View style={styles.divider} />

            <Pressable
              style={styles.contactRow}
              onPress={() =>
                Linking.openURL("mailto:contact.prepvault@gmail.com")
              }
            >
              <View style={[styles.iconCircle, { backgroundColor: "#fef3c7" }]}>
                <Ionicons name="mail" size={20} color="#b45309" />
              </View>
              <View style={styles.contactTextGroup}>
                <Text style={styles.contactLabel}>Email Support</Text>
                <Text style={styles.contactValue}>
                  contact.prepvault@gmail.com
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
            </Pressable>

            <View style={styles.divider} />

            <Pressable
              style={styles.contactRow}
              onPress={() => Linking.openURL("https://prepvaultapp.vercel.app")}
            >
              <View style={[styles.iconCircle, { backgroundColor: "#ecfdf5" }]}>
                <Ionicons name="globe-outline" size={20} color="#059669" />
              </View>
              <View style={styles.contactTextGroup}>
                <Text style={styles.contactLabel}>Official Website</Text>
                <Text style={styles.contactValue}>
                  prepvaultapp.vercel.app
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
            </Pressable>

            <View style={styles.divider} />

            <Pressable
              style={styles.contactRow}
              onPress={() =>
                Linking.openURL("https://prepvaultapp.vercel.app/privacy.html")
              }
            >
              <View style={[styles.iconCircle, { backgroundColor: "#f0f9ff" }]}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={20}
                  color="#0284c7"
                />
              </View>
              <View style={styles.contactTextGroup}>
                <Text style={styles.contactLabel}>Privacy Policy</Text>
                <Text style={styles.contactValue}>
                  How we protect your account & data
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
            </Pressable>

            <View style={styles.divider} />

            <Pressable
              style={styles.contactRow}
              onPress={() =>
                Linking.openURL("https://prepvaultapp.vercel.app/terms.html")
              }
            >
              <View style={[styles.iconCircle, { backgroundColor: "#f5f3ff" }]}>
                <Ionicons
                  name="document-text-outline"
                  size={20}
                  color="#7c3aed"
                />
              </View>
              <View style={styles.contactTextGroup}>
                <Text style={styles.contactLabel}>Terms & Refund Policy</Text>
                <Text style={styles.contactValue}>
                  Terms of use & strict no-refund policy
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
            </Pressable>

            <View style={styles.divider} />

            <Pressable
              style={styles.contactRow}
              onPress={() =>
                Linking.openURL(
                  "mailto:contact.prepvault@gmail.com?subject=Account%20Deletion%20Request",
                )
              }
            >
              <View style={[styles.iconCircle, { backgroundColor: "#fee2e2" }]}>
                <Ionicons name="trash-outline" size={20} color="#dc2626" />
              </View>
              <View style={styles.contactTextGroup}>
                <Text style={styles.contactLabel}>Account Deletion</Text>
                <Text style={styles.contactValue}>
                  Email{"\n"}contact.prepvault@gmail.com to delete your account
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
            </Pressable>
          </View>

          {/* Submit Query Card */}
          <View style={styles.card}>
            <Text style={styles.cardHeading}>Send us a Message</Text>
            <Text style={styles.cardSubheading}>
              Have a question, issue, or feedback? Drop it below.
            </Text>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Title / Subject</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Issue opening 2025 paper"
                placeholderTextColor="#94a3b8"
                value={title}
                onChangeText={setTitle}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Your Query / Feedback</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Describe your issue or request in detail..."
                placeholderTextColor="#94a3b8"
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                value={query}
                onChangeText={setQuery}
              />
            </View>

            <Pressable
              style={[styles.submitButton, loading && styles.disabledButton]}
              onPress={handleSubmitQuery}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <View style={styles.buttonInner}>
                  <Ionicons name="send" size={18} color="#ffffff" />
                  <Text style={styles.submitButtonText}>Submit Query</Text>
                </View>
              )}
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <BottomNav active="support" />
    </SafeAreaView>
  );
}

const baseStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  headerContainer: {
    backgroundColor: "#1e1b4b",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#ffffff",
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 13,
    color: "#94a3b8",
  },
  content: {
    padding: 20,
    paddingBottom: 100,
  },
  main: {
    width: "100%",
    maxWidth: 600,
    gap: 16,
    alignSelf: "center",
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  cardHeading: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#1e293b",
    marginBottom: 4,
  },
  cardSubheading: {
    fontSize: 13,
    color: "#64748b",
    marginBottom: 16,
  },
  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  contactTextGroup: {
    flex: 1,
    marginLeft: 14,
  },
  contactLabel: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#1e293b",
  },
  contactValue: {
    fontSize: 13,
    color: "#64748b",
  },
  divider: {
    height: 1,
    backgroundColor: "#f1f5f9",
    marginVertical: 12,
  },
  inputGroup: {
    gap: 6,
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#334155",
  },
  input: {
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: "#1e293b",
  },
  textArea: {
    height: 100,
    paddingTop: 12,
  },
  submitButton: {
    backgroundColor: "#2563eb",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 6,
  },
  disabledButton: {
    opacity: 0.7,
  },
  buttonInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  submitButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "bold",
  },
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
  navItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  navText: {
    fontSize: 12,
    color: "#64748b",
    fontWeight: "500",
  },
  navTextActive: {
    color: "#2563eb",
    fontWeight: "600",
  },
});
