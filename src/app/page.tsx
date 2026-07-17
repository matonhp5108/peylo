import { AppShell } from "@/components/app-shell";
import { MaintenancePage } from "@/components/maintenance-page";
import { PwaGate } from "@/components/pwa-gate";

export default function Home() {
  const maintenanceMode =
    process.env.NEXT_PUBLIC_MAINTENANCE_MODE !== "false";

  if (maintenanceMode) {
    return <MaintenancePage />;
  }

  return (
    <PwaGate>
      <AppShell />
    </PwaGate>
  );
}
