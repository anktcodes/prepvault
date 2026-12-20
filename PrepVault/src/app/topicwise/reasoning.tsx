import PdfFolderScreen from "../../components/PdfFolderScreen";
import PremiumGate from "../../components/PremiumGate";

export default function ReasoningTopics() {
  return (
    <PremiumGate>
      <PdfFolderScreen title="Reasoning Tests" folderPath="topicwise/reasoning" />
    </PremiumGate>
  );
}
