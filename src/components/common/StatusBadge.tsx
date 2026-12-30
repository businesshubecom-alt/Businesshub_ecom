import { cn } from "@/lib/utils";
import { statusLabel } from "@/utils/format";

const TONES: Record<string, string> = {
  approved: "bg-success/12 text-success border-success/20",
  active: "bg-success/12 text-success border-success/20",
  paid: "bg-success/12 text-success border-success/20",
  delivered: "bg-success/12 text-success border-success/20",
  settled: "bg-success/12 text-success border-success/20",
  withdrawable: "bg-success/12 text-success border-success/20",
  completed: "bg-success/12 text-success border-success/20",
  distributed: "bg-success/12 text-success border-success/20",
  pending: "bg-warning/15 text-warning border-warning/25",
  pending_kyc: "bg-warning/15 text-warning border-warning/25",
  not_submitted: "bg-muted text-muted-foreground border-border",
  mock_pending: "bg-warning/15 text-warning border-warning/25",
  pending_payment: "bg-warning/15 text-warning border-warning/25",
  placed: "bg-warning/15 text-warning border-warning/25",
  locked: "bg-warning/15 text-warning border-warning/25",
  under_review: "bg-info/12 text-info border-info/20",
  info_requested: "bg-warning/15 text-warning border-warning/25",
  accepted: "bg-info/12 text-info border-info/20",
  packed: "bg-info/12 text-info border-info/20",
  shipped: "bg-info/12 text-info border-info/20",
  upcoming: "bg-info/12 text-info border-info/20",
  rejected: "bg-destructive/10 text-destructive border-destructive/20",
  cancelled: "bg-destructive/10 text-destructive border-destructive/20",
  failed: "bg-destructive/10 text-destructive border-destructive/20",
  suspended: "bg-destructive/10 text-destructive border-destructive/20",
  inactive: "bg-muted text-muted-foreground border-border",
  ineligible: "bg-muted text-muted-foreground border-border",
  expired: "bg-destructive/10 text-destructive border-destructive/20",
  returned: "bg-destructive/10 text-destructive border-destructive/20",
  refunded: "bg-info/12 text-info border-info/20",
};

export function StatusBadge({ status, text, className }: { status: string; text?: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        TONES[status] ?? "bg-muted text-muted-foreground border-border",
        className,
      )}
    >
      {text ?? statusLabel(status)}
    </span>
  );
}
