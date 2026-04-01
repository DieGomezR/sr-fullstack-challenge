import { type LucideIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { NotificationPriority, NotificationRecord } from "@/lib/contracts";
import { cn } from "@/lib/utils";

import { formatChannel, formatRelative, formatTimestamp } from "./utils";

const priorityTone: Record<NotificationPriority, string> = {
  low: "border-emerald-400/25 bg-emerald-500/10 text-emerald-100",
  medium: "border-sky-400/25 bg-sky-500/10 text-sky-100",
  high: "border-amber-400/25 bg-amber-500/10 text-amber-100",
  critical: "border-rose-400/25 bg-rose-500/10 text-rose-100",
};

export function SectionCardHeader({
  icon: Icon,
  title,
  description,
}: {
  icon?: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <CardHeader className="border-b border-white/8 px-6 pt-6 pb-5">
      <div className="space-y-2">
        <CardTitle className="flex items-center gap-2 text-white">
          {Icon ? <Icon className="size-4 text-orange-200" /> : null}
          {title}
        </CardTitle>
        <CardDescription className="text-[15px] leading-7 text-slate-400">
          {description}
        </CardDescription>
      </div>
    </CardHeader>
  );
}

export function MetricCard({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <Card className="ops-card py-0">
      <CardContent className="flex items-start justify-between p-5">
        <div>
          <p className="mono text-[0.68rem] uppercase tracking-[0.24em] text-slate-400">
            {label}
          </p>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-white">{value}</p>
          <p className="mt-2 text-sm text-slate-300">{hint}</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-3 text-white">
          <Icon className="size-5" />
        </div>
      </CardContent>
    </Card>
  );
}

export function NotificationItem({
  notification,
  compact = false,
}: {
  notification: NotificationRecord;
  compact?: boolean;
}) {
  return (
    <article
      className={cn(
        "rounded-3xl border border-white/8 bg-white/[0.03] transition hover:border-white/15 hover:bg-white/[0.05] [content-visibility:auto]",
        compact ? "p-4 [contain-intrinsic-size:180px]" : "p-5 [contain-intrinsic-size:220px]"
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline" className="border-white/10 bg-white/[0.04] text-slate-200">
          {formatChannel(notification.channel)}
        </Badge>
        <Badge variant="outline" className={priorityTone[notification.priority]}>
          {notification.priority}
        </Badge>
        <span className="mono ml-auto text-[0.72rem] uppercase tracking-[0.18em] text-slate-500">
          {formatRelative(notification.timestamp)}
        </span>
      </div>
      <h3 className={cn("mt-4 font-medium text-white", compact ? "text-sm" : "text-lg")}>
        {notification.title}
      </h3>
      <p
        className={cn(
          "mt-2 text-slate-300",
          compact ? "line-clamp-3 text-sm leading-6" : "text-sm leading-7"
        )}
      >
        {notification.message}
      </p>
      <div className="mt-4 flex items-center justify-between gap-3 text-xs text-slate-400">
        <span className="mono">#{notification.id}</span>
        <span>{formatTimestamp(notification.timestamp)}</span>
      </div>
    </article>
  );
}
