import { useAuthStore } from "@/hooks/use-auth";
import { useSchedule, useWorkLogs, useCheckInOut, useCreateAlert } from "@/hooks/use-data";
import { format, addMinutes } from "date-fns";
import { ko } from "date-fns/locale";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Clock, MapPin, AlertCircle, LogIn, LogOut, DollarSign } from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import { cn } from "@/lib/utils";

export default function DealerDashboard() {
  const { user } = useAuthStore();
  const dateStr = format(new Date(), "yyyy-MM-dd");
  
  // Queries
  const { data: schedule } = useSchedule(dateStr);
  const { data: logs } = useWorkLogs();
  
  // Mutations
  const { mutate: checkInOut, isPending: isChecking } = useCheckInOut();
  const { mutate: sendAlert, isPending: isAlerting } = useCreateAlert();

  // Local clock
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000 * 60); // update every minute
    return () => clearInterval(timer);
  }, []);

  const currentHourMin = format(now, "HH:mm");

  // Determine current assignment
  const currentAssignment = useMemo(() => {
    if (!schedule?.gridData || !user) return "휴식 / 대기";
    
    // Find slot <= current time, closest one.
    // Assuming keys are "HH:mm". Simple string compare works for 24h format if sorted.
    const grid = schedule.gridData as Record<string, Record<string, string>>;
    const times = Object.keys(grid).sort();
    
    // Simple logic: find current 20min block
    // A better way would be proper time interval checking, but this is MVP approximation
    // Find the latest time slot that is BEFORE or EQUAL to now
    let activeTime = null;
    for (const t of times) {
      if (t <= currentHourMin) activeTime = t;
      else break;
    }
    
    if (activeTime && grid[activeTime]?.[user.id]) {
      return grid[activeTime][user.id];
    }
    return "휴식 / 대기";
  }, [schedule, user, currentHourMin]);

  // Check In Status
  const todayLog = logs?.find(l => l.dealerId === user?.id && l.date === dateStr && !l.checkOut);
  const isCheckedIn = !!todayLog;

  // Stats
  const myLogs = logs?.filter(l => l.dealerId === user?.id) || [];
  const totalHours = myLogs.reduce((acc, log) => acc + Number(log.totalHours || 0), 0);
  const estimatedPay = totalHours * (user?.hourlyRate || 0);

  const handleSOS = () => {
    if (confirm("정말 SOS를 요청하시겠습니까?")) {
      sendAlert({ 
        senderId: user!.id,
        tableId: currentAssignment,
        type: "SOS",
        status: "pending"
      });
    }
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold font-display">안녕하세요, {user?.username}님</h2>
          <p className="text-muted-foreground text-sm">{format(now, "PPP EEEE", { locale: ko })}</p>
        </div>
        <div className="text-right">
          <p className="text-3xl font-mono font-bold text-primary">{currentHourMin}</p>
        </div>
      </div>

      {/* Current Status Card */}
      <Card className="border-none shadow-xl bg-gradient-to-br from-primary to-blue-600 text-white overflow-hidden relative">
        <div className="absolute top-0 right-0 p-32 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        <CardContent className="p-8 text-center space-y-2 relative z-10">
          <p className="text-primary-foreground/80 font-medium">현재 배정된 테이블</p>
          <h1 className="text-5xl font-black tracking-tight drop-shadow-sm">
            {currentAssignment || "-"}
          </h1>
          <div className="flex items-center justify-center gap-2 mt-4 text-sm bg-white/10 w-fit mx-auto px-4 py-1.5 rounded-full backdrop-blur-md">
            <MapPin size={14} />
            <span>위치 확인됨</span>
          </div>
        </CardContent>
      </Card>

      {/* Action Buttons Grid */}
      <div className="grid grid-cols-2 gap-4">
        <Button
          onClick={() => checkInOut({ dealerId: user!.id, type: isCheckedIn ? "check_out" : "check_in" })}
          disabled={isChecking}
          className={cn(
            "h-24 flex flex-col gap-2 text-lg font-bold shadow-lg transition-all hover:scale-[1.02]",
            isCheckedIn 
              ? "bg-slate-100 text-slate-800 hover:bg-slate-200 border-2 border-slate-200" 
              : "bg-green-500 hover:bg-green-600 text-white shadow-green-500/25"
          )}
        >
          {isChecking ? (
            <Loader2 className="animate-spin w-8 h-8" />
          ) : isCheckedIn ? (
            <>
              <LogOut className="w-8 h-8" />
              퇴근하기
            </>
          ) : (
            <>
              <LogIn className="w-8 h-8" />
              출근하기
            </>
          )}
        </Button>

        <Button
          onClick={handleSOS}
          disabled={isAlerting}
          className="h-24 flex flex-col gap-2 text-lg font-bold bg-destructive hover:bg-destructive/90 text-white shadow-lg shadow-destructive/25 transition-all hover:scale-[1.02] active:scale-95"
        >
          {isAlerting ? (
            <Loader2 className="animate-spin w-8 h-8" />
          ) : (
            <>
              <AlertCircle className="w-8 h-8" />
              SOS 요청
            </>
          )}
        </Button>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-6 flex flex-col items-center justify-center text-center">
            <Clock className="w-6 h-6 text-muted-foreground mb-2" />
            <p className="text-xs text-muted-foreground mb-1">총 근무 시간</p>
            <p className="text-2xl font-bold">{totalHours.toFixed(1)}h</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 flex flex-col items-center justify-center text-center">
            <DollarSign className="w-6 h-6 text-muted-foreground mb-2" />
            <p className="text-xs text-muted-foreground mb-1">예상 급여</p>
            <p className="text-xl font-bold text-primary">{estimatedPay.toLocaleString()}원</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
