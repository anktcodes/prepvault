import { Stack } from "expo-router";
import PremiumGate from "../../components/PremiumGate";

export default function PyqLayout() {
  return (
    <PremiumGate>
      <Stack screenOptions={{ headerShown: false }} />
    </PremiumGate>
  );
}
