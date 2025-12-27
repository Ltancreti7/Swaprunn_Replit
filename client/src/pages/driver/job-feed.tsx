import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, DollarSign, Clock, Car } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function JobFeed() {
  const { deliveries, claimDelivery } = useStore();
  const { toast } = useToast();

  const openDeliveries = deliveries.filter(d => d.status === 'open');

  const handleClaim = (id: string) => {
    claimDelivery(id);
    toast({
      title: "Job Claimed!",
      description: "You have successfully claimed this delivery. Go to Active Jobs to start.",
      variant: "default", 
      className: "bg-primary text-white border-none"
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h2 className="text-3xl font-display font-bold tracking-tight">JOB FEED</h2>
        <p className="text-muted-foreground">Available deliveries in your area.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {openDeliveries.length === 0 ? (
          <div className="col-span-full py-12 text-center text-muted-foreground border-2 border-dashed border-border rounded-lg">
            No jobs currently available. Check back later.
          </div>
        ) : (
          openDeliveries.map((delivery) => (
            <Card key={delivery.id} className="overflow-hidden group hover:border-primary/50 transition-all">
              <div className="bg-secondary/50 p-4 border-b border-border flex justify-between items-start">
                 <div className="flex items-center gap-2">
                    <Car className="h-4 w-4 text-primary" />
                    <span className="font-bold truncate max-w-[180px]">{delivery.vehicle_info}</span>
                 </div>
                 <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
                   ${delivery.price}
                 </Badge>
              </div>
              <CardContent className="p-4 space-y-4">
                <div className="space-y-3">
                  <div className="flex gap-3 text-sm">
                    <div className="flex flex-col items-center pt-1">
                      <div className="w-2 h-2 rounded-full bg-primary" />
                      <div className="w-0.5 h-8 bg-border my-1" />
                      <div className="w-2 h-2 rounded-full bg-muted-foreground" />
                    </div>
                    <div className="space-y-4 flex-1">
                      <div>
                        <span className="text-[10px] uppercase text-muted-foreground font-bold">From</span>
                        <p className="text-sm font-medium leading-tight">{delivery.pickup_address}</p>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase text-muted-foreground font-bold">To</span>
                        <p className="text-sm font-medium leading-tight">{delivery.dropoff_address}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <Button 
                  className="w-full font-display font-bold tracking-wide mt-2" 
                  onClick={() => handleClaim(delivery.id)}
                >
                  CLAIM JOB
                </Button>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
