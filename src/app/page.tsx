import { AppShell } from "@/components/app-shell";
import { PwaGate } from "@/components/pwa-gate";

export default function Home() {
  return (
    <PwaGate>
      <AppShell />
    </PwaGate>
  );
}
