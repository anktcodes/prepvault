import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../context/ThemeContext";

export type BottomNavTab = "home" | "analysis" | "profile" | "support";

const TABS: {
  key: BottomNavTab;
  label: string;
  route: "/" | "/analysis" | "/profile" | "/support";
  activeIcon: keyof typeof Ionicons.glyphMap;
  inactiveIcon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    key: "home",
    label: "Home",
    route: "/",
    activeIcon: "home",
    inactiveIcon: "home-outline",
  },
  {
    key: "analysis",
    label: "Analysis",
    route: "/analysis",
    activeIcon: "stats-chart",
    inactiveIcon: "stats-chart-outline",
  },
  {
    key: "profile",
    label: "Profile",
    route: "/profile",
    activeIcon: "person",
    inactiveIcon: "person-outline",
  },
  {
    key: "support",
    label: "Support",
    route: "/support",
    activeIcon: "help-circle",
    inactiveIcon: "help-circle-outline",
  },
];

export default function BottomNav({ active }: { active: BottomNavTab }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const bottomPadding = Math.max(insets.bottom, 12);

  return (
    <View
      style={[
        styles.bottomNav,
        {
          backgroundColor: colors.navBg,
          borderTopColor: colors.navBorder,
          paddingBottom: bottomPadding,
          height: 56 + bottomPadding,
        },
      ]}
    >
      {TABS.map((tab) => {
        const isActive = tab.key === active;
        const inactiveColor = isDark ? "#94a3b8" : "#64748b";
        return (
          <Pressable
            key={tab.key}
            style={styles.navItem}
            onPress={() => {
              if (!isActive) {
                router.push(tab.route as any);
              }
            }}
          >
            <Ionicons
              name={isActive ? tab.activeIcon : tab.inactiveIcon}
              size={22}
              color={isActive ? colors.primary : inactiveColor}
            />
            <Text
              style={[
                styles.navText,
                { color: isActive ? colors.primary : inactiveColor },
                isActive && styles.navTextActive,
              ]}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bottomNav: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#ffffff",
    flexDirection: "row",
    justifyContent: "space-around",
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
    paddingTop: 8,
    elevation: 8,
  },
  navItem: { flex: 1, alignItems: "center", justifyContent: "center", gap: 3 },
  navText: { fontSize: 12, color: "#64748b", fontWeight: "500" },
  navTextActive: { color: "#2563eb", fontWeight: "600" },
});
