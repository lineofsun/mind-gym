import { TrainerConsole } from "../../trainer-console.tsx";

export default async function TrainerInquiryPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <TrainerConsole initialCode={code} />;
}
