export default function OfflinePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-4">
      <div className="panel rounded-xl p-6">
        <div className="sys-label mb-2">SYSTEM</div>
        <h1 className="text-2xl font-semibold">Offline shell</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Last synced data stays on this device. Reconnect to write new missions, ledger entries, or cigarette logs.
        </p>
      </div>
    </main>
  );
}
