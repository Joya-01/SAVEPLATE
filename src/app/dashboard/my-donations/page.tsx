 "use client";

import { useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useCurrentUser } from "@/hooks/use-current-user";
import { format } from "date-fns";
import { Package, Leaf, Heart } from "lucide-react";
import { useMyDonations } from "@/hooks/use-donations";
import { useRouter } from "next/navigation";

export default function MyDonationsPage() {
  const router = useRouter();
  const { user: currentUser, loading } = useCurrentUser();
  const { donations: myDonations } = useMyDonations(currentUser?.id);

  useEffect(() => {
    if (!loading && !currentUser) router.replace("/login");
  }, [currentUser, loading, router]);

  if (!loading && !currentUser) return null;
  
  const totalDonations = myDonations.length;
  const edibleDonations = myDonations.filter(d => d.category === 'Edible').length;
  const impact = totalDonations * 12; // Mock impact calculation

  return (
    <div className="flex flex-col gap-6">
        <div className="grid gap-4 md:grid-cols-3">
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Donations</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
            <div className="text-2xl font-bold">{totalDonations}</div>
            <p className="text-xs text-muted-foreground">items listed</p>
            </CardContent>
        </Card>
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Edible Donations</CardTitle>
            <Leaf className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
            <div className="text-2xl font-bold">{edibleDonations}</div>
            <p className="text-xs text-muted-foreground">suitable for consumption</p>
            </CardContent>
        </Card>
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Meals Provided (est.)</CardTitle>
            <Heart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
            <div className="text-2xl font-bold">~{impact}</div>
            <p className="text-xs text-muted-foreground">lives impacted</p>
            </CardContent>
        </Card>
        </div>
      <Card>
        <CardHeader>
          <CardTitle>My Donation History</CardTitle>
          <CardDescription>A record of all your generous contributions.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Food Type</TableHead>
                <TableHead>Date Listed</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Claimed By</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {myDonations.map((donation) => (
                <TableRow key={donation.id}>
                  <TableCell className="font-medium">{donation.foodType}</TableCell>
                  <TableCell>{format(donation.createdAt, "PPP")}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{donation.category}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={donation.status === "completed" ? "default" : "secondary"} className={donation.status === 'completed' ? 'bg-primary/80' : ''}>
                      {donation.status}
                    </Badge>
                  </TableCell>
                  <TableCell>{donation.claimedBy?.name || "N/A"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
