import type { ConnectionState } from "./types";

type HeroOverviewProps = {
  connectionState: ConnectionState;
};

export function HeroOverview({ connectionState }: HeroOverviewProps) {
  return (
    <section className="rounded-[30px] border border-white/10 bg-[var(--surface-strong)] p-6 shadow-[0_24px_80px_rgba(3,7,18,0.34)]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.28em] text-orange-200">
            Logistics Notification Hub
          </p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-white">
            Real-time warehouse event monitoring
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300">
            First functional dashboard version with live updates, channel
            subscriptions, filters, and notification creation from the UI.
          </p>
        </div>

        <div
          className={`rounded-full border px-4 py-2 text-sm ${
            connectionState === "connected"
              ? "border-emerald-400/25 bg-emerald-500/10 text-emerald-100"
              : connectionState === "connecting"
                ? "border-amber-400/25 bg-amber-500/10 text-amber-100"
                : "border-rose-400/25 bg-rose-500/10 text-rose-100"
          }`}
        >
          {connectionState === "connected"
            ? "Connected"
            : connectionState === "connecting"
              ? "Connecting"
              : "Disconnected"}
        </div>
      </div>
    </section>
  );
}
