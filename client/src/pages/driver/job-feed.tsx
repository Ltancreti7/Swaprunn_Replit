import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { deliveriesAPI } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Car } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function JobFeed() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: deliveries = [], isLoading } = useQuery({
    queryKey: ["deliveries"],
    queryFn: deliveriesAPI.list,
  });

  const claimMutation = useMutation({
    mutationFn: deliveriesAPI.claim,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["deliveries"] });
      toast({
        title: "Job Claimed!",
        description: "You have successfully claimed this delivery. Go to Active Jobs to start.",
        className: "bg-primary text-white border-none"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Claim",
        description: error.message || "This delivery may have already been claimed.",
        variant: "destructive",
      });
    },
  });

  const openDeliveries = deliveries.filter(d => d.status === 'open');

  const handleClaim = (id: string) => {
    claimMutation.mutate(id);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h2 className="text-3xl font-display font-bold tracking-tight">JOB FEED</h2>
        <p className="text-muted-foreground">Available deliveries in your area.</p>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Loading available jobs...</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {openDeliveries.length === 0 ? (
            <div className="col-span-full py-12 text-center text-muted-foreground border-2 border-dashed border-border rounded-lg">
              No jobs currently available. Check back later.
            </div>
          ) : (
            openDeliveries.map((delivery) => (
              <Card key={delivery.id} className="overflow-hidden group hover:border-primary/50 transition-all" data-testid={`card-job-${delivery.id}`}>
                <div className="bg-secondary/50 p-4 border-b border-border flex justify-between items-start">
                  <div className="flex items-center gap-2">
                    <Car className="h-4 w-4 text-primary" />
                    <span className="font-bold truncate max-w-[180px]" data-testid={`text-vehicle-${delivery.id}`}>{delivery.vehicleInfo}</span>
                  </div>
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
                          <p className="text-sm font-medium leading-tight">{delivery.pickupAddress}</p>
                        </div>
                        <div>
                          <span className="text-[10px] uppercase text-muted-foreground font-bold">To</span>
                          <p className="text-sm font-medium leading-tight">{delivery.dropoffAddress}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <Button 
                    className="w-full font-display font-bold tracking-wide mt-2" 
                    onClick={() => handleClaim(delivery.id)}
                    disabled={claimMutation.isPending}
                    data-testid={`button-claim-${delivery.id}`}
                  >
                    {claimMutation.isPending ? "CLAIMING..." : "CLAIM JOB"}
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );
}
