import { useState } from "react";
import { useLocation } from "wouter";
import { useRegister } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { Link } from "wouter";

const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});
type RegisterValues = z.infer<typeof registerSchema>;

export default function Register() {
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  const registerMutation = useRegister();
  const [error, setError] = useState("");

  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  const onSubmit = (values: RegisterValues) => {
    setError("");
    registerMutation.mutate({ data: values }, {
      onSuccess: (res) => {
        login(res.token, res.user);
        setLocation("/profile");
      },
      onError: (err: any) => {
        setError(err?.data?.error ?? "Registration failed. Please try again.");
      },
    });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4" data-testid="page-register">
      <div className="w-full max-w-md">
        <div className="mb-10 text-center">
          <h1 className="text-primary font-black text-4xl tracking-tighter mb-2">HISTREAM</h1>
          <p className="text-muted-foreground text-sm">Unlimited films and series — one membership</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-8 shadow-2xl">
          <h2 className="text-2xl font-bold text-foreground mb-6">Create Account</h2>
          {error && (
            <div className="mb-4 rounded-lg bg-destructive/10 border border-destructive/30 px-4 py-3 text-sm text-destructive" data-testid="error-register">
              {error}
            </div>
          )}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-muted-foreground text-xs uppercase tracking-wider">Full Name</FormLabel>
                  <FormControl>
                    <Input data-testid="input-name" placeholder="Your name" className="bg-muted/50 border-border/50 text-foreground placeholder:text-muted-foreground/50 h-12" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="email" render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-muted-foreground text-xs uppercase tracking-wider">Email</FormLabel>
                  <FormControl>
                    <Input data-testid="input-email" type="email" placeholder="you@example.com" className="bg-muted/50 border-border/50 text-foreground placeholder:text-muted-foreground/50 h-12" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="password" render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-muted-foreground text-xs uppercase tracking-wider">Password</FormLabel>
                  <FormControl>
                    <Input data-testid="input-password" type="password" placeholder="Min. 6 characters" className="bg-muted/50 border-border/50 text-foreground placeholder:text-muted-foreground/50 h-12" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <Button data-testid="button-register" type="submit" disabled={registerMutation.isPending} className="w-full h-12 bg-primary hover:bg-primary/90 text-white font-semibold mt-2">
                {registerMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Start Watching"}
              </Button>
            </form>
          </Form>
          <p className="mt-6 text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link href="/login" className="text-primary hover:text-primary/80 font-medium transition-colors">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
