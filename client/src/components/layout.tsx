import { useStore } from "@/lib/store";
import { authAPI } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Truck, PlusCircle, LayoutDashboard, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect } from "react";

export default function Layout({ children }: { children: React.ReactNode }) {
  const { currentUser, setCurrentUser } = useStore();
  const [location, setLocation] = useLocation();

  // Check auth status on mount and subscribe to auth changes
  useEffect(() => {
    // Get initial session
    authAPI.getSession().then(session => {
      if (session?.user) {
        authAPI.getUser().then(user => {
          if (user) setCurrentUser(user);
        });
      }
    });

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        const user = await authAPI.getUser();
        if (user) setCurrentUser(user);
      } else if (event === 'SIGNED_OUT') {
        setCurrentUser(null);
        setLocation("/");
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [setCurrentUser, setLocation]);

  const handleLogout = async () => {
    await authAPI.signOut();
    setCurrentUser(null);
    setLocation("/");
  };

  if (!currentUser) return <>{children}</>;

  const isDriver = currentUser.role === "driver";

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row">
      {/* Sidebar / Mobile Header */}
      <aside className="w-full md:w-64 bg-card border-b md:border-r border-border p-4 flex flex-row md:flex-col justify-between items-center md:items-stretch sticky top-0 z-50 md:h-screen">
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 p-2 rounded-lg">
            <Truck className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="font-display font-bold text-xl tracking-wider text-white">SWAPRUNN</h1>
            <p className="text-xs text-muted-foreground font-mono uppercase">{currentUser.role}</p>
          </div>
        </div>

        <nav className="hidden md:flex flex-col gap-2 mt-8">
          {isDriver ? (
            <>
              <NavItem href="/driver/feed" icon={<LayoutDashboard />} label="Job Feed" active={location === "/driver/feed"} />
              <NavItem href="/driver/active" icon={<Truck />} label="My Jobs" active={location === "/driver/active"} />
            </>
          ) : (
            <>
              <NavItem href="/dealer/dashboard" icon={<LayoutDashboard />} label="Dashboard" active={location === "/dealer/dashboard"} />
              <NavItem href="/dealer/create" icon={<PlusCircle />} label="New Delivery" active={location === "/dealer/create"} />
            </>
          )}
        </nav>

        <div className="md:mt-auto flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={handleLogout} className="text-muted-foreground hover:text-white" data-testid="button-logout">
            <LogOut className="h-5 w-5" />
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto">
        <div className="max-w-5xl mx-auto">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-border p-2 flex justify-around pb-safe">
        {isDriver ? (
          <>
            <MobileNavItem href="/driver/feed" icon={<LayoutDashboard />} label="Feed" active={location === "/driver/feed"} />
            <MobileNavItem href="/driver/active" icon={<Truck />} label="Jobs" active={location === "/driver/active"} />
          </>
        ) : (
          <>
            <MobileNavItem href="/dealer/dashboard" icon={<LayoutDashboard />} label="Dash" active={location === "/dealer/dashboard"} />
            <MobileNavItem href="/dealer/create" icon={<PlusCircle />} label="Create" active={location === "/dealer/create"} />
          </>
        )}
      </nav>
    </div>
  );
}

function NavItem({ href, icon, label, active }: { href: string, icon: any, label: string, active: boolean }) {
  return (
    <Link href={href}>
      <a className={cn(
        "flex items-center gap-3 px-3 py-2 rounded-md transition-all font-medium font-display tracking-wide uppercase text-sm",
        active 
          ? "bg-primary text-white shadow-[0_0_15px_rgba(220,38,38,0.3)]" 
          : "text-muted-foreground hover:bg-secondary hover:text-white"
      )}>
        {icon}
        {label}
      </a>
    </Link>
  );
}

function MobileNavItem({ href, icon, label, active }: { href: string, icon: any, label: string, active: boolean }) {
  return (
    <Link href={href}>
      <a className={cn(
        "flex flex-col items-center justify-center p-2 rounded-md w-full transition-colors",
        active ? "text-primary" : "text-muted-foreground"
      )}>
        {icon}
        <span className="text-[10px] font-bold uppercase mt-1">{label}</span>
      </a>
    </Link>
  );
}
