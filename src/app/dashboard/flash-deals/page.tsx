"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { PlusCircle } from "lucide-react";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useFlashDeals, useMyFlashDeals } from "@/hooks/use-flash-deals";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FlashDealsList } from "@/components/flash-deals/flash-deals-list";
import { CreateFlashDealForm } from "@/components/flash-deals/create-flash-deal-form";

export default function FlashDealsPage() {
  const router = useRouter();
  const { user, loading: userLoading } = useCurrentUser();
  const { deals, loading: dealsLoading } = useFlashDeals();
  const { deals: myDeals, loading: myDealsLoading } = useMyFlashDeals(user?.id);
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    if (!userLoading && !user) {
      router.replace("/login");
    }
  }, [router, user, userLoading]);

  const activeDeals = useMemo(
    () => deals.filter((deal) => deal.status === "active" && deal.expiresAt.getTime() > Date.now()),
    [deals]
  );

  if (!userLoading && !user) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Flash Deals Marketplace</h2>
          <p className="text-sm text-muted-foreground">
            Limited-time discounted surplus meals to reduce waste quickly.
          </p>
        </div>
        {user?.role === "donor" ? (
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button>
                <PlusCircle className="mr-2 h-4 w-4" />
                Add Flash Deal
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[680px]">
              <DialogHeader>
                <DialogTitle>Create Flash Deal</DialogTitle>
                <DialogDescription>
                  Publish a high-discount meal deal with an expiry timer and contact method.
                </DialogDescription>
              </DialogHeader>
              <CreateFlashDealForm onCreated={() => setCreateOpen(false)} />
            </DialogContent>
          </Dialog>
        ) : null}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Live Deals</CardTitle>
        </CardHeader>
        <CardContent>
          {dealsLoading ? (
            <p className="text-sm text-muted-foreground">Loading deals...</p>
          ) : (
            <FlashDealsList deals={activeDeals} />
          )}
        </CardContent>
      </Card>

      {user?.role === "donor" ? (
        <Card>
          <CardHeader>
            <CardTitle>My Flash Deals</CardTitle>
          </CardHeader>
          <CardContent>
            {myDealsLoading ? (
              <p className="text-sm text-muted-foreground">Loading your deals...</p>
            ) : (
              <FlashDealsList deals={myDeals} />
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

