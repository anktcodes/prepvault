import PdfFolderScreen from "../../components/PdfFolderScreen";
import PremiumGate from "../../components/PremiumGate";

export default function Page2024() {
  return (
    <PremiumGate>
      <PdfFolderScreen title="CUET PG 2024 Papers" folderPath="pyq/2024" />
    </PremiumGate>
  );
}
