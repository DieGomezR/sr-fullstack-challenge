import { Clock3, Radio, RefreshCw } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

import type { ConnectionState } from "./types";

type DashboardHeroProps = {
  connectionState: ConnectionState;
  loading: boolean;
  onLast24Hours: () => void;
  onRefresh: () => void;
  websocketUrl: string;
};

export function DashboardHero({
  connectionState,
  loading,
  onLast24Hours,
  onRefresh,
  websocketUrl,
}: DashboardHeroProps) {
  const connectionLabel =
    connectionState === "connected"
      ? "Connected to the real-time hub."
      : connectionState === "connecting"
        ? "Reconnecting to the real-time hub."
        : "Disconnected from the real-time hub.";

  return (
    <Card className="ops-card-strong py-0">
      <CardContent className="grid gap-6 p-6 lg:grid-cols-[minmax(0,1.2fr),380px] lg:p-7">
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <Badge
              variant="outline"
              className="mono border-orange-300/20 bg-orange-400/10 px-3 py-1 text-[0.7rem] uppercase tracking-[0.28em] text-orange-100"
            >
              Logistics Ops Center
            </Badge>
            <Tooltip>
              <TooltipTrigger asChild>
                <Badge
                  variant="outline"
                  className={cn(
                    "gap-2 border px-3 py-1 text-[0.72rem]",
                    connectionState === "connected"
                      ? "border-emerald-400/20 bg-emerald-500/10 text-emerald-100"
                      : connectionState === "connecting"
                        ? "border-amber-400/20 bg-amber-500/10 text-amber-100"
                        : "border-rose-400/20 bg-rose-500/10 text-rose-100"
                  )}
                >
                  <Radio className="size-3.5" />
                  {connectionState === "connected"
                    ? "Socket live"
                    : connectionState === "connecting"
                      ? "Reconnecting"
                      : "Offline"}
                </Badge>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">
                  Endpoint: <span className="mono">{websocketUrl}</span>
                </p>
              </TooltipContent>
            </Tooltip>
            <p className="sr-only" aria-live="polite">
              {connectionLabel}
            </p>
          </div>

          <div>
            <h1 className="max-w-4xl font-heading text-4xl font-semibold tracking-tight text-white sm:text-5xl">
              Operational Dashboard
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              className="border-white/10 bg-white/[0.04] text-slate-100 hover:bg-white/[0.08]"
              onClick={onRefresh}
            >
              <RefreshCw className={cn("size-4", loading && "animate-spin")} />
              Refresh
            </Button>
            <Button
              type="button"
              className="bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={onLast24Hours}
            >
              <Clock3 className="size-4" />
              Last 24h
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
