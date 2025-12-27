import { useStore } from "@/lib/store";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { deliveriesAPI, messagesAPI } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageSquare, Send, CheckCircle, Navigation } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { format } from "date-fns";
import type { RealtimeChannel } from "@supabase/supabase-js";

export default function ActiveJobs() {
  const { currentUser } = useStore();
  const [msgInput, setMsgInput] = useState("");
  const queryClient = useQueryClient();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [channel, setChannel] = useState<RealtimeChannel | null>(null);

  const { data: deliveries = [] } = useQuery({
    queryKey: ["deliveries"],
    queryFn: deliveriesAPI.list,
  });

  // Get active job (claimed or in_progress)
  const activeJob = deliveries.find(d => 
    d.claimedByDriverId === currentUser?.id && 
    (d.status === 'claimed' || d.status === 'in_progress')
  );

  const { data: messages = [] } = useQuery({
    queryKey: ["messages", activeJob?.id],
    queryFn: () => messagesAPI.list(activeJob!.id),
    enabled: !!activeJob,
  });

  // Realtime subscription for messages
  useEffect(() => {
    if (!activeJob) return;

    const messageChannel = supabase
      .channel(`messages:${activeJob.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `delivery_id=eq.${activeJob.id}`,
        },
        () => {
          // Invalidate messages query to refetch
          queryClient.invalidateQueries({ queryKey: ["messages", activeJob.id] });
        }
      )
      .subscribe();

    setChannel(messageChannel);

    return () => {
      messageChannel.unsubscribe();
    };
  }, [activeJob?.id, queryClient]);

  // Realtime subscription for delivery status changes
  useEffect(() => {
    if (!activeJob) return;

    const deliveryChannel = supabase
      .channel(`delivery:${activeJob.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'deliveries',
          filter: `id=eq.${activeJob.id}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["deliveries"] });
        }
      )
      .subscribe();

    return () => {
      deliveryChannel.unsubscribe();
    };
  }, [activeJob?.id, queryClient]);

  const sendMutation = useMutation({
    mutationFn: (content: string) => messagesAPI.send(activeJob!.id, content),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["messages", activeJob?.id] });
      setMsgInput("");
    },
  });

  const completeMutation = useMutation({
    mutationFn: (id: string) => deliveriesAPI.updateStatus(id, "completed"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["deliveries"] });
    },
  });

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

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

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgInput.trim()) return;
    sendMutation.mutate(msgInput);
  };

  return (
    <div className="grid lg:grid-cols-3 gap-6 h-[calc(100vh-140px)] animate-in fade-in duration-500">
      {/* Job Details Column */}
      <div className="lg:col-span-2 space-y-6">
        <div>
          <h2 className="text-3xl font-display font-bold tracking-tight text-primary">ACTIVE DELIVERY</h2>
          <p className="text-muted-foreground font-mono">ID: {activeJob.id.substring(0, 8).toUpperCase()}</p>
        </div>

        <Card className="border-primary/20 bg-card/50">
          <CardContent className="p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h3 className="text-2xl font-bold" data-testid="text-active-vehicle">{activeJob.vehicleInfo}</h3>
                <p className="text-sm text-muted-foreground">Vehicle Transfer</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="p-4 bg-secondary/30 rounded-lg space-y-2">
                <span className="text-xs uppercase font-bold text-muted-foreground">Pickup Location</span>
                <div className="flex items-center justify-between">
                  <p className="text-lg">{activeJob.pickupAddress}</p>
                  <Button size="icon" variant="ghost"><Navigation className="h-4 w-4" /></Button>
                </div>
              </div>
              
              <div className="p-4 bg-secondary/30 rounded-lg space-y-2">
                <span className="text-xs uppercase font-bold text-muted-foreground">Dropoff Location</span>
                <div className="flex items-center justify-between">
                  <p className="text-lg">{activeJob.dropoffAddress}</p>
                  <Button size="icon" variant="ghost"><Navigation className="h-4 w-4" /></Button>
                </div>
              </div>
            </div>

            <div className="pt-4">
              <Button 
                className="w-full h-14 text-xl font-display font-bold tracking-widest bg-green-600 hover:bg-green-700 text-white"
                onClick={() => completeMutation.mutate(activeJob.id)}
                disabled={completeMutation.isPending}
                data-testid="button-complete"
              >
                {completeMutation.isPending ? "COMPLETING..." : "COMPLETE DELIVERY"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Chat Column - Unlocked only after claimed */}
      <Card className="flex flex-col h-full border-border/50">
        <div className="p-4 border-b border-border bg-secondary/20 flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-primary" />
          <span className="font-bold font-display tracking-wide">DEALER CHAT</span>
        </div>
        
        <CardContent className="flex-1 p-0 relative">
          <ScrollArea className="h-[calc(100vh-350px)] p-4" ref={scrollRef}>
            <div className="space-y-4">
              {messages.length === 0 && (
                <p className="text-center text-sm text-muted-foreground py-8">Start the conversation...</p>
              )}
              {messages.map((m) => {
                const isMe = m.senderId === currentUser?.id;
                return (
                  <div key={m.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`} data-testid={`message-${m.id}`}>
                    <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${
                      isMe 
                        ? 'bg-primary text-white rounded-br-none' 
                        : 'bg-secondary text-secondary-foreground rounded-bl-none'
                    }`}>
                      {m.content}
                      <span className="text-[10px] opacity-50 block mt-1 text-right">
                        {format(new Date(m.createdAt), 'h:mm a')}
                      </span>
                    </div>
                  </div>
                );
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
              data-testid="input-message"
            />
            <Button type="submit" size="icon" className="shrink-0" data-testid="button-send">
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
}
