'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Donation } from '@/lib/types';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Clock, MapPin, Tag, HandHeart, Truck, Timer } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

type DonationCardProps = {
  donation: Donation;
  onClaim: (donation: Donation) => void;
  onSchedulePickup: (donation: Donation) => void;
};

const categoryColors: Record<Donation['category'], string> = {
  Edible: 'bg-green-100 text-green-800 border-green-300 dark:bg-green-900/50 dark:text-green-300',
  Usable: 'bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-900/50 dark:text-yellow-300',
  Compost: 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-900/50 dark:text-amber-300',
};

export function DonationCard({ donation, onClaim, onSchedulePickup }: DonationCardProps) {
  const [currentTime, setCurrentTime] = useState(Date.now());
  const donorName = donation.donor?.name?.trim() || 'Anonymous Donor';
  const donorInitial = donorName.charAt(0).toUpperCase();
  const fallbackAvatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(donorName)}&background=e5e7eb&color=374151`;
  const donorAvatarUrl = donation.donor?.avatarUrl || fallbackAvatarUrl;
  const donationImageUrl = typeof donation.imageUrl === 'string' ? donation.imageUrl.trim() : '';
  const isDataUriImage = donationImageUrl.startsWith('data:image/');
  const donationImageHint = typeof donation.imageHint === 'string' ? donation.imageHint : undefined;
  const donationFoodType = typeof donation.foodType === 'string' && donation.foodType.trim() ? donation.foodType : 'Donation item';
  const donationStatus = donation.status ?? 'available';
  const statusLabel = donationStatus.charAt(0).toUpperCase() + donationStatus.slice(1);
  const freshnessWindowMs = 48 * 60 * 60 * 1000;
  const freshnessRemainingMs = donation.createdAt.getTime() + freshnessWindowMs - currentTime;

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 60000);
    return () => window.clearInterval(intervalId);
  }, []);

  const formatFreshness = (remainingMs: number) => {
    const absMs = Math.abs(remainingMs);
    const totalMinutes = Math.floor(absMs / (1000 * 60));
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (remainingMs <= 0) return `Expired ${hours}h ${minutes}m ago`;
    return `${hours}h ${minutes}m left`;
  };

  const renderAction = () => {
    // For prototyping, show actions regardless of role.
    if (donationStatus === 'available') {
        return (
            <Button size="sm" onClick={() => onClaim(donation)} className="w-full sm:w-auto">
                <HandHeart className="mr-2 h-4 w-4" />
                Claim
            </Button>
        );
    }
    
    if (donationStatus === 'claimed' && !donation.pickedUpBy) {
        return (
            <Button size="sm" variant="accent" onClick={() => onSchedulePickup(donation)} className="w-full sm:w-auto">
                <Truck className="mr-2 h-4 w-4" />
                Pickup
            </Button>
        );
    }

    return (
        <Badge variant={donationStatus === 'completed' ? 'default' : 'secondary'} className={donationStatus === 'completed' ? 'bg-primary/80' : ''}>
          {donation.pickedUpBy && donationStatus === 'claimed' ? 'Pickup Scheduled' : statusLabel}
        </Badge>
    );
  };

  return (
    <Card className="flex flex-col h-full overflow-hidden shadow-md hover:shadow-lg transition-shadow duration-300">
      <CardHeader className="p-0">
        <div className="relative h-48 w-full">
          {donationImageUrl ? (
            isDataUriImage ? (
              <img
                src={donationImageUrl}
                alt={donationFoodType}
                className="h-full w-full object-cover"
              />
            ) : (
              <Image
                src={donationImageUrl}
                alt={donationFoodType}
                data-ai-hint={donationImageHint}
                fill
                className="object-cover"
              />
            )
          ) : (
            <div className="h-full w-full bg-muted flex items-center justify-center text-sm text-muted-foreground">
              No image available
            </div>
          )}
          <Badge className={cn('absolute top-2 right-2', categoryColors[donation.category])}>
            {donation.category}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="p-4 flex-1">
        <CardTitle className="font-headline text-lg mb-2 leading-tight">{donationFoodType}</CardTitle>
        <div className="space-y-2 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4" />
            <span>{donation.quantity}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4" />
            <span>{donation.address}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4" />
            <span>{donation.pickupTime}</span>
          </div>
          {donationStatus !== 'completed' && (
            <div className="flex items-center gap-2">
              <Timer className={cn('w-4 h-4', freshnessRemainingMs <= 0 ? 'text-destructive' : 'text-amber-600')} />
              <span className={cn(freshnessRemainingMs <= 0 ? 'text-destructive font-medium' : 'text-amber-700 dark:text-amber-400')}>
                Freshness: {formatFreshness(freshnessRemainingMs)}
              </span>
            </div>
          )}
        </div>
      </CardContent>
      <CardFooter className="p-4 flex-col sm:flex-row gap-2 sm:justify-between items-center border-t">
        <div className="flex items-center gap-2 self-start sm:self-center">
          <Avatar className="h-8 w-8">
            <AvatarImage src={donorAvatarUrl} alt={donorName} />
            <AvatarFallback>{donorInitial}</AvatarFallback>
          </Avatar>
          <div>
            <p className="text-xs font-medium">{donorName}</p>
            <p className="text-xs text-muted-foreground">
              {formatDistanceToNow(donation.createdAt, { addSuffix: true }).replace('about ','')}
            </p>
          </div>
        </div>
        {renderAction()}
      </CardFooter>
    </Card>
  );
}
