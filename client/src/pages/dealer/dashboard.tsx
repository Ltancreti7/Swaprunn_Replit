import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PlusCircle, MapPin, Calendar, Car } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";

export default function DealerDashboard() {
  const { deliveries, currentUser } = useStore();
  
  // Filter deliveries for this dealer
  const myDeliveries = deliveries.filter(d => d.dealership_id === currentUser?.dealership_id);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'bg-green-500/10 text-green-500 hover:bg-green-500/20 border-green-500/20';
      case 'claimed': return 'bg-blue-500/10 text-blue-500 hover:bg-blue-500/20 border-blue-500/20';
      case 'in_progress': return 'bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20 border-yellow-500/20';
      case 'completed': return 'bg-zinc-500/10 text-zinc-500 hover:bg-zinc-500/20 border-zinc-500/20';
      default: return 'bg-secondary text-secondary-foreground';
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-display font-bold tracking-tight">DASHBOARD</h2>
          <p className="text-muted-foreground">Manage your active vehicle transfers.</p>
        </div>
        <Link href="/dealer/create">
          <Button className="gap-2 font-display uppercase tracking-wide">
            <PlusCircle className="h-4 w-4" /> New Delivery
          </Button>
        </Link>
      </div>

      <div className="grid gap-4">
        {myDeliveries.length === 0 ? (
          <Card className="border-dashed border-2 bg-transparent">
            <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Car className="h-12 w-12 mb-4 opacity-20" />
              <p>No active deliveries found.</p>
            </CardContent>
          </Card>
        ) : (
          myDeliveries.map((delivery) => (
            <Card key={delivery.id} className="group hover:border-primary/50 transition-all duration-300 bg-card/50 backdrop-blur-sm">
              <CardContent className="p-6">
                <div className="flex flex-col md:flex-row justify-between gap-4">
                  <div className="space-y-4 flex-1">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                         <div className="p-2 bg-secondary rounded-md">
                           <Car className="h-5 w-5 text-primary" />
                         </div>
                         <div>
                           <h3 className="font-bold text-lg">{delivery.vehicle_info}</h3>
                           <p className="text-xs text-muted-foreground font-mono">ID: {delivery.id.toUpperCase()}</p>
                         </div>
                      </div>
                      <Badge variant="outline" className={`uppercase font-mono ${getStatusColor(delivery.status)}`}>
                        {delivery.status.replace('_', ' ')}
                      </Badge>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4 pt-2">
                      <div className="flex items-center gap-3 text-sm text-muted-foreground">
                        <div className="w-1 h-12 bg-border relative rounded-full mx-1">
                          <div className="absolute top-0 w-3 h-3 -left-1 rounded-full border-2 border-primary bg-background" />
                          <div className="absolute bottom-0 w-3 h-3 -left-1 rounded-full border-2 border-muted-foreground bg-background" />
                        </div>
                        <div className="space-y-4 flex-1">
                          <div>
                            <span className="text-xs uppercase tracking-wider opacity-50 block mb-1">Pickup</span>
                            <span className="text-foreground font-medium">{delivery.pickup_address}</span>
                          </div>
                          <div>
                            <span className="text-xs uppercase tracking-wider opacity-50 block mb-1">Dropoff</span>
                            <span className="text-foreground font-medium">{delivery.dropoff_address}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col justify-between items-end border-l border-border pl-4 gap-4">
                    <div className="text-right">
                       <span className="block text-2xl font-display font-bold">${delivery.price}</span>
                       <span className="text-xs text-muted-foreground">Est. Payout</span>
                    </div>
                    
                    <div className="text-xs text-muted-foreground flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {format(new Date(delivery.created_at), 'MMM d, h:mm a')}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
