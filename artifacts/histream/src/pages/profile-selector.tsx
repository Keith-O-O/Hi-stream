import { useGetProfiles, useCreateProfile } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "wouter";
import { useState } from "react";
import { Loader2, Plus, User, Baby } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

const AVATAR_COLORS = [
  "bg-red-600", "bg-blue-600", "bg-green-600", "bg-yellow-600",
  "bg-purple-600", "bg-pink-600", "bg-indigo-600", "bg-orange-600",
];

const profileSchema = z.object({
  name: z.string().min(1, "Name is required"),
  isKids: z.boolean().default(false),
  language: z.string().default("en"),
});
type ProfileValues = z.infer<typeof profileSchema>;

export default function ProfileSelector() {
  const { setActiveProfile, user } = useAuth();
  const [, setLocation] = useLocation();
  const [showCreate, setShowCreate] = useState(false);
  const { data: profiles, isLoading, refetch } = useGetProfiles();
  const createMutation = useCreateProfile();

  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: "", isKids: false, language: "en" },
  });

  const handleSelectProfile = (id: number) => {
    setActiveProfile(id);
    setLocation("/");
  };

  const handleCreate = (values: ProfileValues) => {
    createMutation.mutate({ data: { ...values, avatarUrl: null } }, {
      onSuccess: () => {
        setShowCreate(false);
        form.reset();
        refetch();
      },
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4" data-testid="page-profiles">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="text-center">
        <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2">Who's watching?</h1>
        <p className="text-muted-foreground mb-12 text-sm">Select your profile to continue</p>

        <div className="flex flex-wrap items-center justify-center gap-6 max-w-2xl">
          {profiles?.map((profile, i) => (
            <motion.button
              key={profile.id}
              data-testid={`button-profile-${profile.id}`}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => handleSelectProfile(profile.id)}
              className="flex flex-col items-center gap-3 group cursor-pointer"
            >
              <div className={`w-24 h-24 md:w-28 md:h-28 rounded-lg ${AVATAR_COLORS[i % AVATAR_COLORS.length]} flex items-center justify-center border-2 border-transparent group-hover:border-white transition-all duration-200 shadow-lg`}>
                {profile.isKids ? (
                  <Baby className="w-12 h-12 text-white" />
                ) : (
                  <User className="w-12 h-12 text-white" />
                )}
              </div>
              <span className="text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                {profile.name}
              </span>
              {profile.isKids && (
                <span className="text-xs text-primary font-medium -mt-2">Kids</span>
              )}
            </motion.button>
          ))}

          {(profiles?.length ?? 0) < 5 && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setShowCreate(true)}
              className="flex flex-col items-center gap-3 group cursor-pointer"
              data-testid="button-add-profile"
            >
              <div className="w-24 h-24 md:w-28 md:h-28 rounded-lg bg-muted border-2 border-dashed border-border group-hover:border-muted-foreground flex items-center justify-center transition-all duration-200">
                <Plus className="w-10 h-10 text-muted-foreground group-hover:text-foreground" />
              </div>
              <span className="text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors">Add Profile</span>
            </motion.button>
          )}
        </div>

        <div className="mt-12">
          <Button variant="outline" onClick={() => { localStorage.removeItem("histream_token"); localStorage.removeItem("histream_profile_id"); setLocation("/login"); }} className="text-muted-foreground border-muted-foreground/30 hover:text-foreground hover:border-foreground">
            Sign out
          </Button>
        </div>
      </motion.div>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="bg-card border-border max-w-sm">
          <DialogHeader>
            <DialogTitle>Add Profile</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleCreate)} className="space-y-4">
              <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem>
                  <FormLabel>Profile Name</FormLabel>
                  <FormControl>
                    <Input data-testid="input-profile-name" placeholder="Name" className="bg-muted/50" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="isKids" render={({ field }) => (
                <FormItem className="flex items-center gap-3">
                  <FormControl>
                    <input type="checkbox" checked={field.value} onChange={field.onChange} className="h-4 w-4 accent-primary" data-testid="checkbox-kids" />
                  </FormControl>
                  <FormLabel className="!mt-0 cursor-pointer">Kids Profile</FormLabel>
                </FormItem>
              )} />
              <Button type="submit" disabled={createMutation.isPending} className="w-full bg-primary hover:bg-primary/90" data-testid="button-create-profile">
                {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create Profile"}
              </Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
