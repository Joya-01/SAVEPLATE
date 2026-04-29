
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useCurrentUser } from "@/hooks/use-current-user";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Truck, Map, Users, MapPin, Clock, Tag, Package, Archive } from "lucide-react";
import type { Donation } from "@/lib/types";
import { MapWithMarker } from "@/components/donations/map-with-marker";
import { useDonations } from "@/hooks/use-donations";
import { useRouter } from "next/navigation";


export default function MyPickupsPage() {
  const router = useRouter();
  const { user: currentUser, loading } = useCurrentUser();
  const { donations } = useDonations();
  const [selectedDonation, setSelectedDonation] = useState<Donation | null>(null);
  const myPickups = donations.filter((d) => d.pickedUpBy?.id === currentUser?.id);
  const fallbackRouteKey = "unknown-route";

  useEffect(() => {
    if (!loading && !currentUser) router.replace("/login");
  }, [currentUser, loading, router]);

  if (!loading && !currentUser) return null;

  const totalPickups = myPickups.length;
  const distance = totalPickups * 7; // Mock calculation
  const communitiesConnected = new Set(
    myPickups.map((p) => `${p.donor?.id ?? fallbackRouteKey}-${p.claimedBy?.id ?? fallbackRouteKey}`)
  ).size;

  return (
    <Dialog onOpenChange={(open) => !open && setSelectedDonation(null)}>
     <div className="flex flex-col gap-6">
        <div className="grid gap-4 md:grid-cols-3">
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Pickups</CardTitle>
            <Truck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
            <div className="text-2xl font-bold">{totalPickups}</div>
            <p className="text-xs text-muted-foreground">deliveries completed</p>
            </CardContent>
        </Card>
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Distance Covered (est.)</CardTitle>
            <Map className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
            <div className="text-2xl font-bold">~{distance} km</div>
            <p className="text-xs text-muted-foreground">connecting communities</p>
            </CardContent>
        </Card>
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Communities Connected</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
            <div className="text-2xl font-bold">{communitiesConnected}</div>
            <p className="text-xs text-muted-foreground">unique routes covered</p>
            </CardContent>
        </Card>
        </div>
        <Card>
        <CardHeader>
            <CardTitle>My Pickups</CardTitle>
            <CardDescription>A history of your volunteer pickups.</CardDescription>
        </CardHeader>
        <CardContent>
            <Table>
            <TableHeader>
                <TableRow>
                <TableHead>Food Type</TableHead>
                <TableHead>From (Donor)</TableHead>
                <TableHead>To (Organization)</TableHead>
                <TableHead>Date Completed</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {myPickups.map((donation) => (
                <TableRow key={donation.id}>
                    <TableCell className="font-medium">{donation.foodType || "Donation item"}</TableCell>
                    <TableCell>{donation.donor?.name || "Anonymous Donor"}</TableCell>
                    <TableCell>{donation.claimedBy?.name}</TableCell>
                    <TableCell>
                    {donation.completedAt ? format(donation.completedAt, "PPP") : "Pending"}
                    </TableCell>
                    <TableCell>
                    <Badge variant={donation.status === "completed" ? "default" : "secondary"}>
                        {donation.status}
                    </Badge>
                    </TableCell>
                    <TableCell>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="sm" onClick={() => setSelectedDonation(donation)}>View Details</Button>
                      </DialogTrigger>
                  </TableCell>
                </TableRow>
                ))}
            </TableBody>
            </Table>
        </CardContent>
        </Card>
        <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
        {selectedDonation && (
          <>
            {(() => {
              const imageUrl = typeof selectedDonation.imageUrl === "string" ? selectedDonation.imageUrl.trim() : "";
              const foodType = typeof selectedDonation.foodType === "string" && selectedDonation.foodType.trim() ? selectedDonation.foodType : "Donation item";
              const donorName = selectedDonation.donor?.name || "Anonymous Donor";
              const donationStatus = selectedDonation.status ?? "available";
              return (
                <>
            <DialogHeader>
              <DialogTitle>{foodType}</DialogTitle>
            </DialogHeader>
            <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                     <div className="relative h-64 w-full rounded-md overflow-hidden border">
                        {imageUrl ? (
                          <Image
                              src={imageUrl}
                              alt={foodType}
                              fill
                              className="object-cover"
                          />
                        ) : (
                          <div className="h-full w-full bg-muted flex items-center justify-center text-sm text-muted-foreground">
                            No image available
                          </div>
                        )}
                    </div>
                    <div>
                        <h3 className="font-semibold mb-2">Route Information</h3>
                        <p className="text-sm text-muted-foreground">
                            <strong>From:</strong> {donorName}
                        </p>
                         <p className="text-sm text-muted-foreground">
                            <strong>To:</strong> {selectedDonation.claimedBy?.name}
                        </p>
                    </div>
                    <div>
                        <h3 className="font-semibold mb-2">Donation Details</h3>
                        <div className="text-sm text-muted-foreground flex items-center gap-2 mb-1"><Tag className="w-4 h-4" /><strong>Category:</strong> <Badge variant="outline">{selectedDonation.category}</Badge></div>
                        <p className="text-sm text-muted-foreground flex items-center gap-2 mb-1"><Package className="w-4 h-4" /><strong>Quantity:</strong> {selectedDonation.quantity}</p>
                        <p className="text-sm text-muted-foreground flex items-center gap-2 mb-1"><Archive className="w-4 h-4" /><strong>Storage:</strong> {selectedDonation.storageCondition}</p>
                        <p className="text-sm text-muted-foreground flex items-center gap-2 mb-1"><Clock className="w-4 h-4" /><strong>Pickup Window:</strong> {selectedDonation.pickupTime}</p>
                        <div className="text-sm text-muted-foreground"><strong>Status:</strong> <Badge variant={donationStatus === "completed" ? "default" : "secondary"}>{donationStatus}</Badge></div>
                    </div>
                </div>
                <div className="space-y-4">
                     <div>
                        <h3 className="font-semibold mb-2">Pickup Location</h3>
                        <p className="text-sm text-muted-foreground flex items-start gap-2">
                            <MapPin className="w-4 h-4 mt-1 flex-shrink-0" />
                            <span>{selectedDonation.address}</span>
                        </p>
                    </div>
                    <div className="h-64 rounded-md overflow-hidden border">
                         <MapWithMarker donationId={selectedDonation.id} />
                    </div>
                    <Button className="w-full" asChild>
                         <a href={`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(selectedDonation.address)}&destination=${encodeURIComponent(selectedDonation.claimedBy?.name || selectedDonation.address)}`} target="_blank" rel="noopener noreferrer">Get Directions</a>
                    </Button>
                </div>
            </div>
                </>
              );
            })()}
          </>
        )}
      </DialogContent>
    </div>
    </Dialog>
  );
}
