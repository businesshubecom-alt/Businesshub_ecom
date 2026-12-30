import { VendorReviewsView } from "@/components/vendor/VendorReviewsView";

export default function ManageVendorReviewsPage() {
  return (
    <VendorReviewsView
      defaultStatus="all"
      title="Manage Reviews"
      description="View and reply to all customer reviews across your products."
    />
  );
}
