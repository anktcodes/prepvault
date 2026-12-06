import { Stack } from "expo-router";
import PremiumGate from "../../components/PremiumGate";

export default function TopicwiseLayout() {
  return (
    <PremiumGate>
      <Stack screenOptions={{ headerShown: false }} />
    </PremiumGate>
  );
}
