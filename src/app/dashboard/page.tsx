
'use client';

import { Suspense, useEffect, useState } from 'react';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from '@/components/ui/dialog';
import { List, Map, PlusCircle } from 'lucide-react';
import DonationsList from './donations-list';
import DonationsMap from './donations-map';
import { Skeleton } from '@/components/ui/skeleton';
import { useCurrentUser } from '@/hooks/use-current-user';
import { DonationForm } from './donate/donation-form';
import type { Donation, User } from '@/lib/types';
import { ClaimDialog } from '@/components/donations/claim-dialog';
import { PickupDialog } from '@/components/donations/pickup-dialog';
import { useToast } from '@/hooks/use-toast';
import { useDonations } from '@/hooks/use-donations';
import { claimDonation, schedulePickup } from '@/lib/donations';
import { useRouter } from 'next/navigation';
import { ExpiryAlert } from '@/components/dashboard/expiry-alert';

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading: userLoading } = useCurrentUser();
  const { toast } = useToast();
  const { donations } = useDonations();
  const [claimingDonation, setClaimingDonation] = useState<Donation | null>(null);
  const [pickupDonation, setPickupDonation] = useState<Donation | null>(null);
  const fallbackDonor: User = {
    id: 'anonymous-donor',
    name: 'Anonymous Donor',
    email: '',
    avatarUrl: '',
    role: 'donor',
  };
  const normalizedDonations = donations.map((donation) => ({
    ...donation,
    donor: donation?.donor ?? fallbackDonor,
  }));
  const freshnessWindowMs = 48 * 60 * 60 * 1000;
  const urgentDonations = normalizedDonations.filter((donation) => {
    if (donation.status === "completed") return false;
    return Date.now() - donation.createdAt.getTime() > freshnessWindowMs;
  });
  
  useEffect(() => {
    if (!userLoading && !user) {
      router.replace('/login');
    }
  }, [router, user, userLoading]);

  const handleClaimSubmit = async (donation: Donation, address: string) => {
    if (!user) return;
    await claimDonation(donation.id, user, address);
    setClaimingDonation(null);
    toast({
      title: "Donation Claimed!",
      description: `You have successfully claimed "${donation.foodType}".`,
    });
  };
  
  const handlePickupSubmit = async (donation: Donation) => {
    if (!user) return;
    await schedulePickup(donation.id, user);
    setPickupDonation(null);
    toast({
      title: "Pickup Scheduled!",
      description: `You are scheduled to pick up "${donation.foodType}".`,
    });
  };

  if (!userLoading && !user) return null;

  return (
    <Tabs defaultValue="list" className="h-full flex flex-col gap-4">
      <ExpiryAlert donations={urgentDonations} />
      <div className="flex items-center">
        <TabsList>
          <TabsTrigger value="list">
            <List className="mr-2 h-4 w-4" />
            List View
          </TabsTrigger>
          <TabsTrigger value="map">
            <Map className="mr-2 h-4 w-4" />
            Map View
          </TabsTrigger>
        </TabsList>
        <div className="ml-auto flex items-center gap-2">
          {user?.role === 'donor' && (
            <Dialog>
              <DialogTrigger asChild>
                <Button>
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Add Donation
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[625px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create a New Donation</DialogTitle>
                  <DialogDescription>
                    Fill out the details below to list your surplus food. Our AI
                    will help categorize it.
                  </DialogDescription>
                </DialogHeader>
                <DonationForm />
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>
      <TabsContent value="list" className="flex-1 mt-4">
        <DonationsList donations={normalizedDonations} onClaim={setClaimingDonation} onSchedulePickup={setPickupDonation} />
      </TabsContent>
      <TabsContent
        value="map"
        className="flex-1 rounded-lg overflow-hidden relative mt-4"
      >
        <Suspense fallback={<Skeleton className="w-full h-full" />}>
          <DonationsMap donations={normalizedDonations} />
        </Suspense>
      </TabsContent>

      {claimingDonation && (
        <ClaimDialog 
            donation={claimingDonation}
            onOpenChange={() => setClaimingDonation(null)}
            onSubmit={(address) => handleClaimSubmit(claimingDonation, address)}
        />
      )}
      {pickupDonation && (
        <PickupDialog
            donation={pickupDonation}
            onOpenChange={() => setPickupDonation(null)}
            onSubmit={() => handlePickupSubmit(pickupDonation)}
        />
      )}
    </Tabs>
  );
}
