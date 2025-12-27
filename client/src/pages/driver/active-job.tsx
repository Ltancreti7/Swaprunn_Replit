import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageSquare, Send, CheckCircle, Navigation } from "lucide-react";
import { useState } from "react";
import { format } from "date-fns";

export default function ActiveJobs() {
  const { deliveries, currentUser, messages, sendMessage, completeDelivery } = useStore();
  const [msgInput, setMsgInput] = useState("");
  
  // Get active job (claimed or in_progress)
  const activeJob = deliveries.find(d => 
    d.claimed_by_driver_id === currentUser?.id && 
    (d.status === 'claimed' || d.status === 'in_progress')
  );

  if (!activeJob) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-4">
        <div className="p-6 bg-secondary rounded-full opacity-20">
           <CheckCircle className="h-12 w-12" />
        </div>
        <h2 className="text-2xl font-display font-bold">No Active Jobs</h2>
        <p className="text-muted-foreground max-w-sm">Go to the Job Feed to claim a new delivery.</p>
      </div>
    );
  }

  const jobMessages = messages.filter(m => m.delivery_id === activeJob.id);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgInput.trim()) return;
    sendMessage(activeJob.id, msgInput);
    setMsgInput("");
  };

  return (
    <div className="grid lg:grid-cols-3 gap-6 h-[calc(100vh-140px)] animate-in fade-in duration-500">
      {/* Job Details Column */}
      <div className="lg:col-span-2 space-y-6">
        <div>
          <h2 className="text-3xl font-display font-bold tracking-tight text-primary">ACTIVE DELIVERY</h2>
          <p className="text-muted-foreground font-mono">ID: {activeJob.id.toUpperCase()}</p>
        </div>

        <Card className="border-primary/20 bg-card/50">
          <CardContent className="p-6 space-y-6">
             <div className="flex items-center justify-between border-b border-border pb-4">
               <div>
                 <h3 className="text-2xl font-bold">{activeJob.vehicle_info}</h3>
                 <p className="text-sm text-muted-foreground">Vehicle Transfer</p>
               </div>
               <div className="text-right">
                 <p className="text-xl font-display font-bold text-primary">${activeJob.price}</p>
               </div>
             </div>

             <div className="space-y-4">
               <div className="p-4 bg-secondary/30 rounded-lg space-y-2">
                 <span className="text-xs uppercase font-bold text-muted-foreground">Pickup Location</span>
                 <div className="flex items-center justify-between">
                    <p className="text-lg">{activeJob.pickup_address}</p>
                    <Button size="icon" variant="ghost"><Navigation className="h-4 w-4" /></Button>
                 </div>
               </div>
               
               <div className="p-4 bg-secondary/30 rounded-lg space-y-2">
                 <span className="text-xs uppercase font-bold text-muted-foreground">Dropoff Location</span>
                 <div className="flex items-center justify-between">
                    <p className="text-lg">{activeJob.dropoff_address}</p>
                    <Button size="icon" variant="ghost"><Navigation className="h-4 w-4" /></Button>
                 </div>
               </div>
             </div>

             <div className="pt-4">
               <Button 
                 className="w-full h-14 text-xl font-display font-bold tracking-widest bg-green-600 hover:bg-green-700 text-white"
                 onClick={() => completeDelivery(activeJob.id)}
               >
                 COMPLETE DELIVERY
               </Button>
             </div>
          </CardContent>
        </Card>
      </div>

      {/* Chat Column */}
      <Card className="flex flex-col h-full border-border/50">
        <div className="p-4 border-b border-border bg-secondary/20 flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-primary" />
          <span className="font-bold font-display tracking-wide">DEALER CHAT</span>
        </div>
        
        <CardContent className="flex-1 p-0 relative">
          <ScrollArea className="h-[calc(100vh-350px)] p-4">
            <div className="space-y-4">
              {jobMessages.length === 0 && (
                <p className="text-center text-sm text-muted-foreground py-8">Start the conversation...</p>
              )}
              {jobMessages.map((m) => {
                const isMe = m.sender_id === currentUser?.id;
                return (
                  <div key={m.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${
                      isMe 
                        ? 'bg-primary text-white rounded-br-none' 
                        : 'bg-secondary text-secondary-foreground rounded-bl-none'
                    }`}>
                      {m.content}
                      <span className="text-[10px] opacity-50 block mt-1 text-right">
                        {format(new Date(m.created_at), 'h:mm a')}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </ScrollArea>
        </CardContent>

        <div className="p-4 border-t border-border bg-card">
          <form onSubmit={handleSend} className="flex gap-2">
            <Input 
              value={msgInput}
              onChange={(e) => setMsgInput(e.target.value)}
              placeholder="Type a message..."
              className="bg-secondary/50 border-0 focus-visible:ring-1 focus-visible:ring-primary"
            />
            <Button type="submit" size="icon" className="shrink-0">
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
}
