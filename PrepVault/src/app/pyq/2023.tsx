import PdfFolderScreen from "../../components/PdfFolderScreen";
import PremiumGate from "../../components/PremiumGate";

export default function Page2023() {
  return (
    <PremiumGate>
      <PdfFolderScreen title="CUET PG 2023 Papers" folderPath="pyq/2023" />
    </PremiumGate>
  );
}
