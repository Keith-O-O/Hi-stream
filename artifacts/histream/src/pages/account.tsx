import { useGetSubscription, useUpdateSubscription, useGetProfiles, useDeleteProfile, useGetCatalogStats, getGetSubscriptionQueryKey, getGetCatalogStatsQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Check, Crown, Star, Zap, Loader2, Trash2, User, Baby } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

const TIERS = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    period: "forever",
    icon: <Zap className="h-5 w-5" />,
    color: "border-border",
    features: ["720p streaming", "Limited content library", "1 screen at a time", "Ads supported"],
  },
  {
    id: "basic",
    name: "Basic",
    price: "$8.99",
    period: "per month",
    icon: <Star className="h-5 w-5" />,
    color: "border-primary/60",
    features: ["1080p Full HD", "Full content library", "2 screens at a time", "Ad-free experience", "Download on 1 device"],
    popular: true,
  },
  {
    id: "premium",
    name: "Premium",
    price: "$15.99",
    period: "per month",
    icon: <Crown className="h-5 w-5" />,
    color: "border-yellow-500/60",
    features: ["4K Ultra HD + HDR", "Full content library", "4 screens at a time", "Ad-free experience", "Download on 6 devices", "Exclusive early access"],
  },
];

const AVATAR_COLORS = [
  "bg-red-600", "bg-blue-600", "bg-green-600", "bg-yellow-600",
  "bg-purple-600", "bg-pink-600",
];

export default function Account() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [changingTier, setChangingTier] = useState<string | null>(null);

  const { data: subscription, isLoading: subLoading } = useGetSubscription({ query: { queryKey: getGetSubscriptionQueryKey() } });
  const { data: profiles, isLoading: profilesLoading } = useGetProfiles();
  const { data: stats } = useGetCatalogStats({ query: { queryKey: getGetCatalogStatsQueryKey() } });
  const updateSub = useUpdateSubscription();
  const deleteProfile = useDeleteProfile();

  const handleChangeTier = (tier: string) => {
    setChangingTier(tier);
    updateSub.mutate({ data: { tier: tier as any } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetSubscriptionQueryKey() });
        toast({ title: "Subscription updated", description: `You're now on the ${tier} plan.` });
        setChangingTier(null);
      },
      onError: () => {
        toast({ title: "Failed to update subscription", variant: "destructive" });
        setChangingTier(null);
      },
    });
  };

  const handleDeleteProfile = (id: number) => {
    deleteProfile.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/profiles"] });
        toast({ title: "Profile deleted" });
      },
    });
  };

  if (subLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pt-20 px-4 md:px-8 pb-16" data-testid="page-account">
      <div className="max-w-4xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <h1 className="text-2xl font-bold text-foreground mb-1">Account</h1>
          <p className="text-muted-foreground text-sm mb-10">{user?.email}</p>

          {/* Stats */}
          {stats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-10">
              {[
                { label: "Total Movies", value: stats.totalMovies },
                { label: "Total Series", value: stats.totalSeries },
                { label: "Genres Available", value: stats.totalGenres },
                { label: "Total Titles", value: stats.totalContent },
              ].map((s) => (
                <div key={s.label} className="bg-card border border-border/60 rounded-lg p-4 text-center">
                  <p className="text-2xl font-bold text-primary">{s.value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
                </div>
              ))}
            </div>
          )}

          {/* Subscription */}
          <section className="mb-10">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">Subscription Plan</h2>
              {subscription && (
                <Badge variant="secondary" className="bg-primary/15 text-primary border-primary/30 capitalize">
                  {subscription.tier} — {subscription.status}
                </Badge>
              )}
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              {TIERS.map((tier) => {
                const isCurrent = subscription?.tier === tier.id;
                return (
                  <motion.div
                    key={tier.id}
                    whileHover={{ y: -2 }}
                    className={`relative rounded-xl border-2 p-5 transition-colors ${isCurrent ? tier.color + " bg-card/80" : "border-border bg-card/40"}`}
                  >
                    {tier.popular && !isCurrent && (
                      <span className="absolute -top-3 left-1/2 -translate-x-1/2 text-xs bg-primary text-white px-3 py-0.5 rounded-full font-medium">Most Popular</span>
                    )}
                    {isCurrent && (
                      <span className="absolute -top-3 left-1/2 -translate-x-1/2 text-xs bg-green-600 text-white px-3 py-0.5 rounded-full font-medium">Current Plan</span>
                    )}
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-primary">{tier.icon}</span>
                      <span className="font-bold text-foreground">{tier.name}</span>
                    </div>
                    <div className="mb-4">
                      <span className="text-2xl font-black text-foreground">{tier.price}</span>
                      <span className="text-xs text-muted-foreground ml-1">{tier.period}</span>
                    </div>
                    <ul className="space-y-1.5 mb-5">
                      {tier.features.map((f) => (
                        <li key={f} className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Check className="h-3.5 w-3.5 text-primary flex-none" />
                          {f}
                        </li>
                      ))}
                    </ul>
                    <Button
                      data-testid={`button-select-tier-${tier.id}`}
                      onClick={() => handleChangeTier(tier.id)}
                      disabled={isCurrent || changingTier === tier.id}
                      size="sm"
                      className={`w-full ${isCurrent ? "bg-muted text-muted-foreground" : "bg-primary hover:bg-primary/90 text-white"}`}
                    >
                      {changingTier === tier.id ? <Loader2 className="h-4 w-4 animate-spin" /> : isCurrent ? "Current" : "Select"}
                    </Button>
                  </motion.div>
                );
              })}
            </div>
          </section>

          {/* Profiles */}
          <section>
            <h2 className="text-lg font-semibold text-foreground mb-4">Profiles</h2>
            {profilesLoading ? (
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            ) : (
              <div className="space-y-3">
                {profiles?.map((profile, i) => (
                  <div key={profile.id} data-testid={`row-profile-${profile.id}`} className="flex items-center gap-4 bg-card border border-border/60 rounded-lg p-4">
                    <div className={`h-10 w-10 rounded-lg ${AVATAR_COLORS[i % AVATAR_COLORS.length]} flex items-center justify-center`}>
                      {profile.isKids ? <Baby className="h-5 w-5 text-white" /> : <User className="h-5 w-5 text-white" />}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-foreground">{profile.name}</p>
                      <p className="text-xs text-muted-foreground">{profile.isKids ? "Kids Profile" : "Adult Profile"} · {profile.language.toUpperCase()}</p>
                    </div>
                    {(profiles?.length ?? 0) > 1 && (
                      <button
                        data-testid={`button-delete-profile-${profile.id}`}
                        onClick={() => handleDeleteProfile(profile.id)}
                        className="text-muted-foreground hover:text-destructive transition-colors p-1"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </motion.div>
      </div>
    </div>
  );
}
