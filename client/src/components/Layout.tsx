import { Link, useLocation } from "wouter";
import { useAuthStore } from "@/hooks/use-auth";
import { LogOut, LayoutDashboard, Users, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { user, logout } = useAuthStore();
  const isAdmin = user?.role === "admin";

  if (!user) {
    return <div className="min-h-screen bg-background flex items-center justify-center p-4">{children}</div>;
  }

  return (
    <div className="min-h-screen bg-muted/20 pb-20 md:pb-0 md:pl-64 transition-all duration-300">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col fixed inset-y-0 left-0 w-64 bg-card border-r border-border shadow-sm z-50">
        <div className="p-6">
          <h1 className="text-2xl font-bold font-display text-primary bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            DEALER PRO
          </h1>
          <p className="text-sm text-muted-foreground mt-1">로테이션 관리 시스템</p>
        </div>

        <nav className="flex-1 px-4 space-y-2">
          {isAdmin ? (
            <>
              <NavItem href="/admin/dashboard" icon={<LayoutDashboard />} label="로테이션 보드" active={location === "/admin/dashboard"} />
              <NavItem href="/admin/dealers" icon={<Users />} label="딜러 관리" active={location === "/admin/dealers"} />
              <NavItem href="/admin/alerts" icon={<AlertTriangle />} label="SOS 알림" active={location === "/admin/alerts"} />
            </>
          ) : (
            <NavItem href="/dashboard" icon={<LayoutDashboard />} label="내 대시보드" active={location === "/dashboard"} />
          )}
        </nav>

        <div className="p-4 border-t border-border">
          <div className="flex items-center gap-3 px-2 mb-4">
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
              {user.username.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="font-medium text-sm">{user.username}</p>
              <p className="text-xs text-muted-foreground capitalize">{user.role}</p>
            </div>
          </div>
          <button
            onClick={() => logout()}
            className="w-full flex items-center gap-2 px-4 py-2 text-sm text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
          >
            <LogOut size={16} />
            로그아웃
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="md:hidden h-16 bg-card border-b border-border flex items-center justify-between px-4 sticky top-0 z-40 shadow-sm">
        <span className="font-bold font-display text-primary">DEALER PRO</span>
        <button onClick={() => logout()} className="p-2 text-muted-foreground hover:text-foreground">
          <LogOut size={20} />
        </button>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto p-4 md:p-8 animate-in fade-in duration-500">
        {children}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-card border-t border-border flex items-center justify-around px-4 z-50 safe-area-bottom">
        {isAdmin ? (
          <>
            <MobileNavItem href="/admin/dashboard" icon={<LayoutDashboard />} label="보드" active={location === "/admin/dashboard"} />
            <MobileNavItem href="/admin/dealers" icon={<Users />} label="딜러" active={location === "/admin/dealers"} />
            <MobileNavItem href="/admin/alerts" icon={<AlertTriangle />} label="알림" active={location === "/admin/alerts"} />
          </>
        ) : (
          <MobileNavItem href="/dashboard" icon={<LayoutDashboard />} label="홈" active={location === "/dashboard"} />
        )}
      </nav>
    </div>
  );
}

function NavItem({ href, icon, label, active }: { href: string; icon: React.ReactNode; label: string; active: boolean }) {
  return (
    <Link href={href} className={cn(
      "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200",
      active 
        ? "bg-primary text-primary-foreground shadow-md shadow-primary/25" 
        : "text-muted-foreground hover:bg-muted hover:text-foreground"
    )}>
      {icon}
      {label}
    </Link>
  );
}

function MobileNavItem({ href, icon, label, active }: { href: string; icon: React.ReactNode; label: string; active: boolean }) {
  return (
    <Link href={href} className={cn(
      "flex flex-col items-center justify-center w-full h-full gap-1 text-[10px] font-medium transition-colors",
      active ? "text-primary" : "text-muted-foreground"
    )}>
      {/* Clone element to force size on mobile icons if needed, or rely on lucid default */}
      <div className={active ? "text-primary" : "text-muted-foreground"}>{icon}</div>
      {label}
    </Link>
  );
}
