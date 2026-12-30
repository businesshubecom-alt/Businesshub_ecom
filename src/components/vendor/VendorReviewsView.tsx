"use client";

import { useCallback, useEffect, useState } from "react";
import { MessageSquareReply, Star } from "lucide-react";
import { toast } from "sonner";
import { productService } from "@/services/product.service";
import type { ProductReview } from "@/types";
import { errMsg } from "@/utils/format";
import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

type ReviewRow = ProductReview & {
  productName: string;
  productImage: string;
  productSku: string;
};

export function VendorReviewsView({
  defaultStatus = "all",
  title,
  description,
}: {
  defaultStatus?: string;
  title: string;
  description: string;
}) {
  const [rows, setRows] = useState<ReviewRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [replying, setReplying] = useState<ReviewRow | null>(null);
  const [replyText, setReplyText] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await productService.listVendorReviews({ status: defaultStatus });
      setRows(data);
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setLoading(false);
    }
  }, [defaultStatus]);

  useEffect(() => {
    void load();
  }, [load]);

  const submitReply = async () => {
    if (!replying) return;
    try {
      await productService.replyVendorReview(replying.productId, replying.id, {
        vendorReply: replyText,
      });
      toast.success("Reply saved");
      setReplying(null);
      setReplyText("");
      await load();
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} />

      <DataTable
        loading={loading}
        rows={rows}
        rowKey={(r) => `${r.productId}-${r.id}`}
        emptyTitle="No reviews found"
        columns={[
          {
            header: "Product",
            cell: (r) => (
              <div className="flex items-center gap-2.5">
                {r.productImage ? (
                  <img src={r.productImage} alt="" className="size-9 rounded border object-cover" />
                ) : null}
                <div>
                  <p className="text-xs font-semibold text-secondary">{r.productName}</p>
                  <p className="text-[11px] text-muted-foreground">{r.productSku}</p>
                </div>
              </div>
            ),
          },
          { header: "Customer", cell: (r) => r.reviewerName },
          {
            header: "Rating",
            cell: (r) => (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                <Star className="size-3.5 fill-amber-500 text-amber-500" /> {r.rating}/5
              </span>
            ),
          },
          {
            header: "Comment",
            cell: (r) => (
              <div className="max-w-sm text-xs">
                <p>{r.comment}</p>
                {r.vendorReply ? (
                  <p className="mt-1 rounded bg-muted/60 px-2 py-1 text-[11px] text-secondary">
                    <strong>Your Reply:</strong> {r.vendorReply}
                  </p>
                ) : null}
              </div>
            ),
          },
          {
            header: "Status",
            cell: (r) => <StatusBadge status={r.status ?? "approved"} />,
          },
          {
            header: "Actions",
            className: "text-right",
            cell: (r) => (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setReplying(r);
                  setReplyText(r.vendorReply ?? "");
                }}
              >
                <MessageSquareReply className="size-3.5" /> Reply
              </Button>
            ),
          },
        ]}
      />

      <Dialog open={Boolean(replying)} onOpenChange={(o) => !o && setReplying(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reply to Customer Review</DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground">{replying?.comment}</p>
          <Textarea
            rows={4}
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Write a helpful response..."
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setReplying(null)}>
              Cancel
            </Button>
            <Button onClick={() => void submitReply()}>Save Reply</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
