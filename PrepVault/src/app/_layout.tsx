import type { Session } from "@supabase/supabase-js";
import * as Updates from "expo-updates";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { Alert, StatusBar as RNStatusBar, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import SplashVideoOverlay from "../components/SplashVideoOverlay";
import { PremiumAccessProvider } from "../context/PremiumAccessContext";
import { ThemeProvider, useTheme } from "../context/ThemeContext";
import { getDeviceId } from "../lib/device";
import { registerPushToken } from "../lib/notifications";
import { getStoredProfile } from "../lib/profileCache";
import { prefetchAllQuestionImages } from "../lib/questionImageCache";
import { ALL_QUESTION_IMAGE_PATHS } from "../constants/mockTestData";
import { supabase } from "../lib/supabase";

type AccessState = "loading" | "signedOut" | "checking" | "allowed";

function RootNavigator() {
  const { isDark, colors } = useTheme();
  const insets = useSafeAreaInsets();
  const segments = useSegments();
  const rootRoute = segments[0] as string | undefined;
  const hasDarkHeader =
    rootRoute !== "reader" &&
    rootRoute !== "login" &&
    rootRoute !== "google-auth";
  const barIsLight = hasDarkHeader ? true : isDark;

  useEffect(() => {
    RNStatusBar.setBarStyle(
      barIsLight ? "light-content" : "dark-content",
      true,
    );
  }, [barIsLight]);

  return (
    <>
      <StatusBar style={barIsLight ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: "slide_from_right",
          animationDuration: 220,
          gestureEnabled: true,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" options={{ animation: "fade" }} />
        <Stack.Screen name="analysis" options={{ animation: "fade" }} />
        <Stack.Screen name="profile" options={{ animation: "fade" }} />
        <Stack.Screen name="support" options={{ animation: "fade" }} />
        <Stack.Screen name="upgrade" options={{ animation: "slide_from_bottom" }} />
        <Stack.Screen name="login" options={{ animation: "fade" }} />
        <Stack.Screen name="google-auth" options={{ animation: "fade" }} />
      </Stack>
      {hasDarkHeader && insets.top > 0 && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: insets.top,
            backgroundColor: colors.headerBg,
            zIndex: 999,
            elevation: 999,
          }}
        />
      )}
    </>
  );
}

export default function RootLayout() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [access, setAccess] = useState<AccessState>("loading");
  const [showSplashVideo, setShowSplashVideo] = useState(true);

  const router = useRouter();
  const segments = useSegments();

  // Preload cached profile into memory immediately so Home/Profile don't flash
  useEffect(() => {
    void getStoredProfile();
  }, []);

  // Check for EAS OTA updates and prompt user to restart once downloaded
  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return;

    let cancelled = false;
    async function checkOtaUpdate() {
      try {
        const update = await Updates.checkForUpdateAsync();
        if (!update.isAvailable || cancelled) return;

        await Updates.fetchUpdateAsync();
        if (cancelled) return;

        Alert.alert(
          "Update Ready",
          "A new version of PrepVault has been downloaded. Restart now to apply the latest changes?",
          [
            { text: "Later", style: "cancel" },
            {
              text: "Restart Now",
              onPress: () => {
                void Updates.reloadAsync();
              },
            },
          ],
        );
      } catch (error) {
        console.warn("OTA update check skipped:", error);
      }
    }

    void checkOtaUpdate();
    return () => {
      cancelled = true;
    };
  }, []);

  // Listen for authentication changes
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setAuthReady(true);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Verify the registered device
  useEffect(() => {
    if (!authReady) return;

    if (!session) {
      setAccess("signedOut");
      return;
    }

    let cancelled = false;

    async function verifyDevice() {
      try {
        setAccess("checking");

        const deviceId = await getDeviceId();

        const { data, error } = await supabase.rpc("register_device", {
          p_device_id: deviceId,
        });

        if (error) throw error;

        if (cancelled) return;

        if (data === true) {
          setAccess("allowed");
        } else {
          Alert.alert(
            "Device not authorised",
            "This account is already registered on another device. Please contact the PrepVault administrator.",
          );

          await supabase.auth.signOut();
        }
      } catch (error) {
        if (cancelled) return;

        console.error("Device verification failed:", error);

        Alert.alert(
          "Verification failed",
          "Could not verify your device. Please check your internet connection and sign in again.",
        );

        await supabase.auth.signOut();
      }
    }

    verifyDevice();

    return () => {
      cancelled = true;
    };
  }, [session?.user.id, authReady]);

  // Register Expo push token & prefetch question images once user is signed in
  useEffect(() => {
    if (access !== "allowed" || !session?.user.id) return;
    void registerPushToken(session.user.id, session.user.email);
    void prefetchAllQuestionImages(ALL_QUESTION_IMAGE_PATHS);
  }, [access, session?.user.id]);

  // Control access to application routes
  useEffect(() => {
    if (access === "loading" || access === "checking") return;

    const isLoginScreen = segments[0] === "login";

    if (access === "signedOut" && !isLoginScreen) {
      router.replace("/login");
    } else if (access === "allowed" && isLoginScreen) {
      router.replace("/");
    }
  }, [access, segments]);

  return (
    <ThemeProvider>
      <PremiumAccessProvider
        userId={session?.user.id ?? null}
        enabled={access === "allowed"}
      >
        <View style={{ flex: 1 }}>
          <RootNavigator />
          {showSplashVideo && (
            <SplashVideoOverlay onFinish={() => setShowSplashVideo(false)} />
          )}
        </View>
      </PremiumAccessProvider>
    </ThemeProvider>
  );
}
