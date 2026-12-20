import PdfFolderScreen from "../../components/PdfFolderScreen";
import PremiumGate from "../../components/PremiumGate";

export default function ComputerTopics() {
  return (
    <PremiumGate>
      <PdfFolderScreen
        title="Computer Science Tests"
        folderPath="topicwise/computer"
      />
    </PremiumGate>
  );
}
