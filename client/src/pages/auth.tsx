import { useStore } from "@/lib/store";
import { authAPI } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Truck } from "lucide-react";
import { useLocation } from "wouter";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

export default function AuthPage() {
  const { setCurrentUser } = useStore();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<string>("salesperson");
  const [dealershipId, setDealershipId] = useState<string>("d1111111-1111-1111-1111-111111111111");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      if (isLogin) {
        await authAPI.signIn(email, password);
      } else {
        await authAPI.signUp(
          email,
          password,
          fullName,
          role,
          role !== 'driver' ? dealershipId : undefined
        );
      }

      const user = await authAPI.getUser();
      if (user) {
        setCurrentUser(user);
        setLocation(user.role === 'driver' ? '/driver/feed' : '/dealer/dashboard');
      }
    } catch (error: any) {
      toast({
        title: isLogin ? "Login Failed" : "Sign Up Failed",
        description: error.message || "Please check your credentials",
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
            <CardTitle className="text-center">{isLogin ? "Sign In" : "Create Account"}</CardTitle>
            <CardDescription className="text-center">
              {isLogin ? "Welcome back to SwapRunn" : "Join the SwapRunn network"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <div className="space-y-2">
                  <Label>Full Name</Label>
                  <Input 
                    type="text" 
                    placeholder="John Doe" 
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    className="bg-secondary/50 border-white/5"
                    data-testid="input-fullname"
                  />
                </div>
              )}

              <div className="space-y-2">
                <Label>Email Address</Label>
                <Input 
                  type="email" 
                  placeholder="name@company.com" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="bg-secondary/50 border-white/5"
                  data-testid="input-email"
                />
              </div>

              <div className="space-y-2">
                <Label>Password</Label>
                <Input 
                  type="password" 
                  placeholder={isLogin ? "Enter password" : "Create password (min 6 chars)"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  className="bg-secondary/50 border-white/5"
                  data-testid="input-password"
                />
              </div>

              {!isLogin && (
                <>
                  <div className="space-y-2">
                    <Label>Role</Label>
                    <Select value={role} onValueChange={setRole}>
                      <SelectTrigger className="bg-secondary/50 border-white/5">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="salesperson">Dealer / Salesperson</SelectItem>
                        <SelectItem value="dealer_admin">Dealer Admin</SelectItem>
                        <SelectItem value="driver">Independent Driver</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {role !== 'driver' && (
                    <div className="space-y-2">
                      <Label>Dealership</Label>
                      <Select value={dealershipId} onValueChange={setDealershipId}>
                        <SelectTrigger className="bg-secondary/50 border-white/5">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="d1111111-1111-1111-1111-111111111111">Prestige Motors</SelectItem>
                          <SelectItem value="d2222222-2222-2222-2222-222222222222">AutoHub Central</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </>
              )}
              
              <Button 
                type="submit" 
                className="w-full font-display font-bold tracking-wide text-lg h-12"
                disabled={isLoading}
                data-testid="button-submit"
              >
                {isLoading ? "PROCESSING..." : isLogin ? "SIGN IN" : "CREATE ACCOUNT"}
              </Button>

              <div className="text-center pt-4">
                <button
                  type="button"
                  onClick={() => setIsLogin(!isLogin)}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  {isLogin ? "Need an account? Sign up" : "Already have an account? Sign in"}
                </button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
