import PdfFolderScreen from "../../components/PdfFolderScreen";
import PremiumGate from "../../components/PremiumGate";

export default function Page2025() {
  return (
    <PremiumGate>
      <PdfFolderScreen title="CUET PG 2025 Papers" folderPath="pyq/2025" />
    </PremiumGate>
  );
}
