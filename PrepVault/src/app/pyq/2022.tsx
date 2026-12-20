import PdfFolderScreen from "../../components/PdfFolderScreen";
import PremiumGate from "../../components/PremiumGate";

export default function Page2022() {
  return (
    <PremiumGate>
      <PdfFolderScreen title="CUET PG 2022 Papers" folderPath="pyq/2022" />
    </PremiumGate>
  );
}
