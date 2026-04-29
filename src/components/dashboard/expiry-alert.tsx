"use client";

import { AlertTriangle } from "lucide-react";
import type { Donation } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type ExpiryAlertProps = {
  donations: Donation[];
};

function formatOverdue(createdAt: Date) {
  const hours = Math.floor((Date.now() - createdAt.getTime()) / (1000 * 60 * 60));
  return `${hours}h overdue`;
}

export function ExpiryAlert({ donations }: ExpiryAlertProps) {
  if (donations.length === 0) return null;

  return (
    <Card className="border-destructive/40 bg-destructive/5">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-destructive">
          <AlertTriangle className="h-5 w-5" />
          Urgent Action Required
        </CardTitle>
        <CardDescription>
          {donations.length} donation(s) have crossed the 48-hour freshness window.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {donations.map((donation) => (
          <div
            key={donation.id}
            className="flex flex-col gap-2 rounded-md border border-destructive/20 bg-background p-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="text-sm font-medium">{donation.foodType || "Donation item"}</p>
              <p className="text-xs text-muted-foreground">{donation.address || "Address not provided"}</p>
            </div>
            <Badge variant="destructive">{formatOverdue(donation.createdAt)} </Badge>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

