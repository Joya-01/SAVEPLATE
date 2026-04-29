import type { FlashDeal } from "@/lib/types";
import { FlashDealCard } from "@/components/flash-deals/flash-deal-card";

type FlashDealsListProps = {
  deals: FlashDeal[];
};

export function FlashDealsList({ deals }: FlashDealsListProps) {
  if (deals.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
        No flash deals available right now.
      </div>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
      {deals.map((deal) => (
        <FlashDealCard key={deal.id} deal={deal} />
      ))}
    </div>
  );
}

