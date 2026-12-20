import PdfFolderScreen from "../../components/PdfFolderScreen";
import PremiumGate from "../../components/PremiumGate";

export default function Page2026() {
  return (
    <PremiumGate>
      <PdfFolderScreen title="CUET PG 2026 Papers" folderPath="pyq/2026" />
    </PremiumGate>
  );
}
