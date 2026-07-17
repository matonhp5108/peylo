import Image from "next/image";

export function MaintenancePage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--background)] px-6 py-12 text-[var(--text-primary)]">
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--primary)] opacity-10 blur-3xl"
      />

      <section className="relative w-full max-w-lg rounded-3xl border border-[var(--card-stroke)] bg-[var(--surface)] p-8 text-center shadow-2xl shadow-black/25 sm:p-12">
        <Image
          src="/peylo-icon.png"
          alt="Peylo"
          width={72}
          height={72}
          priority
          className="mx-auto mb-7 rounded-2xl"
        />

        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-primary)]">
          <span className="h-2 w-2 rounded-full bg-[var(--warning)]" />
          Temporarily offline
        </div>

        <h1 className="text-balance text-3xl font-bold tracking-tight text-[var(--text-bright)] sm:text-4xl">
          Down until Supabase recovery
        </h1>
        <p className="mx-auto mt-5 max-w-md text-pretty text-base leading-7 text-[var(--text-primary)]">
          Peylo is temporarily unavailable while we recover the database. Your
          learning data is our priority. Please check back soon.
        </p>
      </section>
    </main>
  );
}
