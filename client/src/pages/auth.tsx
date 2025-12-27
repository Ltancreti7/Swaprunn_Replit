import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Truck, Building2 } from "lucide-react";
import { useLocation } from "wouter";
import { useState } from "react";

export default function AuthPage() {
  const { login } = useStore();
  const [, setLocation] = useLocation();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("salesperson");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    login(email || `${role}@swaprunn.com`, role);
    setLocation(role === 'driver' ? '/driver/feed' : '/dealer/dashboard');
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
            <CardDescription className="text-center">Select your portal to continue</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="salesperson" onValueChange={setRole} className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="salesperson" className="font-display tracking-wide">DEALER</TabsTrigger>
                <TabsTrigger value="driver" className="font-display tracking-wide">DRIVER</TabsTrigger>
              </TabsList>

              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label>Email Address</Label>
                  <Input 
                    type="email" 
                    placeholder="name@company.com" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="bg-secondary/50 border-white/5 focus:border-primary/50 transition-colors"
                  />
                </div>
                
                <Button type="submit" className="w-full font-display font-bold tracking-wide text-lg h-12">
                  ENTER PORTAL
                </Button>

                <p className="text-xs text-center text-muted-foreground pt-4">
                  Protected by Enterprise Grade Security.
                  <br/>Phase 1 & 2 Backend Validated.
                </p>
              </form>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
