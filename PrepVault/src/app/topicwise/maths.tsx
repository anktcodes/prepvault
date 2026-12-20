import PdfFolderScreen from "../../components/PdfFolderScreen";
import PremiumGate from "../../components/PremiumGate";

export default function MathsTopics() {
  return (
    <PremiumGate>
      <PdfFolderScreen title="Maths Tests" folderPath="topicwise/maths" />
    </PremiumGate>
  );
}
