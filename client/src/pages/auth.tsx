import { useStore } from "@/lib/store";
import { authAPI } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Truck } from "lucide-react";
import { useLocation } from "wouter";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

export default function AuthPage() {
  const { setCurrentUser } = useStore();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("password");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState("salesperson");
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const user = await authAPI.login(email, password);
      setCurrentUser(user);
      setLocation(user.role === 'driver' ? '/driver/feed' : '/dealer/dashboard');
    } catch (error: any) {
      toast({
        title: "Login Failed",
        description: error.message || "Invalid credentials",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-zinc-900 via-background to-background p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center space-y-2">
          <div className="inline-flex p-4 bg-primary/10 rounded-2xl mb-4 ring-1 ring-primary/20">
            <Truck className="h-12 w-12 text-primary" />
          </div>
          <h1 className="text-4xl font-display font-bold tracking-tighter text-white">SWAPRUNN</h1>
          <p className="text-muted-foreground">Professional Automotive Logistics</p>
        </div>

        <Card className="border-border/50 bg-card/50 backdrop-blur-sm shadow-2xl">
          <CardHeader>
            <CardTitle className="text-center">Welcome Back</CardTitle>
            <CardDescription className="text-center">Sign in to continue</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label>Email Address</Label>
                <Input 
                  type="email" 
                  placeholder="name@company.com" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="bg-secondary/50 border-white/5 focus:border-primary/50 transition-colors"
                  data-testid="input-email"
                />
              </div>

              <div className="space-y-2">
                <Label>Password</Label>
                <Input 
                  type="password" 
                  placeholder="Enter password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="bg-secondary/50 border-white/5 focus:border-primary/50 transition-colors"
                  data-testid="input-password"
                />
              </div>
              
              <Button 
                type="submit" 
                className="w-full font-display font-bold tracking-wide text-lg h-12"
                disabled={isLoading}
                data-testid="button-login"
              >
                {isLoading ? "SIGNING IN..." : "SIGN IN"}
              </Button>

              <p className="text-xs text-center text-muted-foreground pt-4">
                Demo: Use any email to test. First-time users will be auto-registered.
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
