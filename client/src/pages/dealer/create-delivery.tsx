import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deliveriesAPI } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";

interface CreateForm {
  pickupAddress: string;
  dropoffAddress: string;
  vehicleInfo: string;
  notes: string;
}

export default function CreateDelivery() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset } = useForm<CreateForm>();

  const createMutation = useMutation({
    mutationFn: deliveriesAPI.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["deliveries"] });
      toast({
        title: "Delivery Created",
        description: "Drivers have been notified of the new delivery.",
      });
      setLocation("/dealer/dashboard");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create delivery",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: CreateForm) => {
    createMutation.mutate(data);
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto animate-in slide-in-from-bottom-5 duration-500">
      <Link href="/dealer/dashboard">
        <Button variant="ghost" className="pl-0 hover:pl-2 transition-all gap-2 text-muted-foreground mb-4" data-testid="button-back">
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
                {...register("vehicleInfo", { required: true })} 
                placeholder="e.g. 2024 BMW X5 (VIN ending 4932)"
                className="bg-secondary/50"
                data-testid="input-vehicle-info"
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Pickup Address</Label>
                <Input 
                  {...register("pickupAddress", { required: true })} 
                  placeholder="Dealership or Lot Location"
                  className="bg-secondary/50"
                  data-testid="input-pickup"
                />
              </div>
              <div className="space-y-2">
                <Label>Dropoff Address</Label>
                <Input 
                  {...register("dropoffAddress", { required: true })} 
                  placeholder="Destination Address"
                  className="bg-secondary/50"
                  data-testid="input-dropoff"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Special Instructions / Notes</Label>
              <Textarea 
                {...register("notes")} 
                placeholder="Gate codes, key location, contact person..."
                className="bg-secondary/50 min-h-[100px]"
                data-testid="input-notes"
              />
            </div>

            <Button 
              type="submit" 
              className="w-full h-12 font-display font-bold tracking-wide text-lg"
              disabled={createMutation.isPending}
              data-testid="button-submit"
            >
              {createMutation.isPending ? "PUBLISHING..." : "PUBLISH TO NETWORK"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
