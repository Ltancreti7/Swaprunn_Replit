import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";

interface CreateForm {
  pickup_address: string;
  dropoff_address: string;
  vehicle_info: string;
  notes: string;
}

export default function CreateDelivery() {
  const { createDelivery } = useStore();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { register, handleSubmit } = useForm<CreateForm>();

  const onSubmit = (data: CreateForm) => {
    createDelivery(data);
    toast({
      title: "Delivery Created",
      description: "Drivers have been notified via Edge Functions.",
    });
    setLocation("/dealer/dashboard");
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto animate-in slide-in-from-bottom-5 duration-500">
      <Link href="/dealer/dashboard">
        <Button variant="ghost" className="pl-0 hover:pl-2 transition-all gap-2 text-muted-foreground mb-4">
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </Button>
      </Link>

      <div>
        <h2 className="text-3xl font-display font-bold tracking-tight">CREATE DELIVERY</h2>
        <p className="text-muted-foreground">Request a driver for a vehicle transfer.</p>
      </div>

      <Card>
        <CardContent className="p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-2">
              <Label>Vehicle Information</Label>
              <Input 
                {...register("vehicle_info", { required: true })} 
                placeholder="e.g. 2024 BMW X5 (VIN ending 4932)"
                className="bg-secondary/50"
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Pickup Address</Label>
                <Input 
                  {...register("pickup_address", { required: true })} 
                  placeholder="Dealership or Lot Location"
                  className="bg-secondary/50"
                />
              </div>
              <div className="space-y-2">
                <Label>Dropoff Address</Label>
                <Input 
                  {...register("dropoff_address", { required: true })} 
                  placeholder="Destination Address"
                  className="bg-secondary/50"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Special Instructions / Notes</Label>
              <Textarea 
                {...register("notes")} 
                placeholder="Gate codes, key location, contact person..."
                className="bg-secondary/50 min-h-[100px]"
              />
            </div>

            <Button type="submit" className="w-full h-12 font-display font-bold tracking-wide text-lg">
              PUBLISH TO NETWORK
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
