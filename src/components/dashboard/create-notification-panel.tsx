import type {
  NotificationInput,
  NotificationPriority,
} from "@/lib/contracts";

type CreateNotificationPanelProps = {
  formState: NotificationInput;
  submitError: string | null;
  isSubmitting: boolean;
  onSubmit: React.FormEventHandler<HTMLFormElement>;
  onChange: (patch: Partial<NotificationInput>) => void;
};

export function CreateNotificationPanel({
  formState,
  submitError,
  isSubmitting,
  onSubmit,
  onChange,
}: CreateNotificationPanelProps) {
  return (
    <section className="rounded-[28px] border border-white/10 bg-[var(--surface)] p-5">
      <h2 className="text-lg font-medium text-white">Create notification</h2>

      <form className="mt-5 space-y-4" onSubmit={onSubmit}>
        <input
          name="channel"
          value={formState.channel}
          onChange={(event) => onChange({ channel: event.target.value })}
          placeholder="warehouse-east"
          className="h-11 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-white outline-none"
        />
        <input
          name="title"
          value={formState.title}
          onChange={(event) => onChange({ title: event.target.value })}
          placeholder="Package delayed"
          className="h-11 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-white outline-none"
        />
        <textarea
          name="message"
          value={formState.message}
          onChange={(event) => onChange({ message: event.target.value })}
          placeholder="Describe the operational event"
          className="min-h-28 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-white outline-none"
        />
        <select
          value={formState.priority}
          onChange={(event) =>
            onChange({ priority: event.target.value as NotificationPriority })
          }
          className="h-11 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-white outline-none"
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="critical">Critical</option>
        </select>

        {submitError ? (
          <div className="rounded-2xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
            {submitError}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={isSubmitting}
          className="h-11 w-full rounded-2xl bg-orange-400 px-4 font-medium text-slate-950 transition hover:bg-orange-300 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSubmitting ? "Creating..." : "Create notification"}
        </button>
      </form>
    </section>
  );
}
