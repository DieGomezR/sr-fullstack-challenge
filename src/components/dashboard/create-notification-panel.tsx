import type { FormEvent } from "react";

import { Loader2, SendHorizonal } from "lucide-react";

import { SectionCardHeader } from "@/components/dashboard/presentation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { NotificationInput, NotificationPriority } from "@/lib/contracts";

type CreateNotificationPanelProps = {
  formState: NotificationInput;
  isSubmitting: boolean;
  onFieldChange: (field: "channel" | "title" | "message", value: string) => void;
  onPriorityChange: (value: NotificationPriority) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  submitError: string | null;
};

export function CreateNotificationPanel({
  formState,
  isSubmitting,
  onFieldChange,
  onPriorityChange,
  onSubmit,
  submitError,
}: CreateNotificationPanelProps) {
  return (
    <Card className="ops-card py-0">
      <SectionCardHeader
        icon={SendHorizonal}
        title="Create Notification"
        description="Test the REST + WebSocket flow."
      />
      <CardContent className="pt-5 pb-6">
        <form className="space-y-4" onSubmit={onSubmit}>
          <div className="space-y-2">
            <label
              htmlFor="create-channel"
              className="mono text-[0.68rem] uppercase tracking-[0.24em] text-slate-400"
            >
              Channel
            </label>
            <Input
              id="create-channel"
              name="channel"
              value={formState.channel}
              onChange={(event) => onFieldChange("channel", event.target.value)}
              placeholder="warehouse-east"
              className="h-11 border-white/10 bg-white/[0.04] text-white placeholder:text-slate-500"
            />
          </div>
          <div className="space-y-2">
            <label
              htmlFor="create-title"
              className="mono text-[0.68rem] uppercase tracking-[0.24em] text-slate-400"
            >
              Title
            </label>
            <Input
              id="create-title"
              name="title"
              value={formState.title}
              onChange={(event) => onFieldChange("title", event.target.value)}
              placeholder="Package delayed"
              className="h-11 border-white/10 bg-white/[0.04] text-white placeholder:text-slate-500"
            />
          </div>
          <div className="space-y-2">
            <label
              htmlFor="create-message"
              className="mono text-[0.68rem] uppercase tracking-[0.24em] text-slate-400"
            >
              Message
            </label>
            <Textarea
              id="create-message"
              name="message"
              value={formState.message}
              onChange={(event) => onFieldChange("message", event.target.value)}
              placeholder="Describe the operational event"
              className="min-h-28 border-white/10 bg-white/[0.04] text-white placeholder:text-slate-500"
            />
          </div>
          <div className="space-y-2">
            <label
              htmlFor="create-priority"
              className="mono text-[0.68rem] uppercase tracking-[0.24em] text-slate-400"
            >
              Priority
            </label>
            <Select
              value={formState.priority}
              onValueChange={(value) => onPriorityChange(value as NotificationPriority)}
            >
              <SelectTrigger
                id="create-priority"
                className="h-11 w-full border-white/10 bg-white/[0.04] text-white"
              >
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {submitError ? (
            <div
              role="alert"
              className="rounded-2xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-100"
            >
              {submitError}
            </div>
          ) : null}

          <Button
            type="submit"
            className="h-11 w-full bg-primary text-primary-foreground hover:bg-primary/90"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Sending event
              </>
            ) : (
              <>
                <SendHorizonal className="size-4" />
                Create notification
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
