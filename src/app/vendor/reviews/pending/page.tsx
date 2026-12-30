import { VendorReviewsView } from "@/components/vendor/VendorReviewsView";

export default function PendingVendorReviewsPage() {
  return (
    <VendorReviewsView
      defaultStatus="pending"
      title="Pending Reviews"
      description="Customer reviews awaiting moderation across your listings."
    />
  );
}
