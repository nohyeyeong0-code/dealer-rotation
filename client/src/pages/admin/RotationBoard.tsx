import { useState, useMemo, useEffect, useRef } from "react";
import { useUsers, useSchedule, useUpdateSchedule, useWorkLogs } from "@/hooks/use-data";
import { format, addMinutes, startOfDay, setHours, setMinutes, parseISO } from "date-fns";
import { ko } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loader2, Calendar as CalendarIcon, Clock, Save } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const START_HOUR = 14; // 2 PM start
const END_HOUR = 26; // 2 AM next day (effectively 02:00)
const INTERVAL_MIN = 20;

const TABLE_OPTIONS = [
  "Baccarat-1", "Baccarat-2", "Baccarat-3", 
  "Blackjack-1", "Roulette-1", 
  "Break", "Meal", "None"
];

export default function RotationBoard() {
  const [date, setDate] = useState<Date>(new Date());
  const dateStr = format(date, "yyyy-MM-dd");
  
  const { data: users, isLoading: usersLoading } = useUsers();
  const { data: scheduleData, isLoading: scheduleLoading } = useSchedule(dateStr);
  const { data: workLogs } = useWorkLogs();
  const { mutate: updateSchedule, isPending: isSaving } = useUpdateSchedule();

  const [grid, setGrid] = useState<Record<string, Record<string, string>>>({});
  const [currentTime, setCurrentTime] = useState(new Date());
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const dealers = useMemo(() => users?.filter(u => u.role === 'dealer') || [], [users]);

  const timeSlots = useMemo(() => {
    const slots = [];
    let current = setMinutes(setHours(startOfDay(date), START_HOUR), 0);
    const totalSlots = (END_HOUR - START_HOUR) * (60 / INTERVAL_MIN);

    for (let i = 0; i < totalSlots; i++) {
      slots.push(format(current, "HH:mm"));
      current = addMinutes(current, INTERVAL_MIN);
    }
    return slots;
  }, [date]);

  useEffect(() => {
    if (scheduleData?.gridData) {
      setGrid(scheduleData.gridData as Record<string, Record<string, string>>);
    } else {
      setGrid({});
    }
  }, [scheduleData]);

  const handleCellChange = (time: string, dealerId: number, value: string) => {
    const newGrid = {
      ...grid,
      [time]: {
        ...(grid[time] || {}),
        [dealerId.toString()]: value
      }
    };
    setGrid(newGrid);
    updateSchedule({
      date: dateStr,
      gridData: newGrid
    });
  };

  const currentSlot = useMemo(() => {
    const nowStr = format(currentTime, "HH:mm");
    return timeSlots.find((slot, index) => {
      const nextSlot = timeSlots[index + 1];
      if (!nextSlot) return nowStr >= slot;
      return nowStr >= slot && nowStr < nextSlot;
    });
  }, [currentTime, timeSlots]);

  const getDealerPayInfo = (dealerId: number) => {
    const log = workLogs?.find(l => l.dealerId === dealerId && l.date === dateStr);
    if (!log) return { hours: "0", pay: "0" };
    return {
      hours: log.totalHours || "0",
      pay: log.dailyPay || "0"
    };
  };

  if (usersLoading || scheduleLoading) return (
    <div className="flex items-center justify-center min-h-[400px]">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold font-display flex items-center gap-2">
            로테이션 타임라인
            {isSaving && <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />}
          </h2>
          <p className="text-muted-foreground">딜러별 시간 배정을 관리합니다 (실시간 동기화)</p>
        </div>
        
        <div className="flex items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="w-[240px] justify-start text-left font-normal border-border/50">
                <CalendarIcon className="mr-2 h-4 w-4" />
                {format(date, "PPP", { locale: ko })}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar
                mode="single"
                selected={date}
                onSelect={(d) => d && setDate(d)}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      <Card className="border-border/50 shadow-xl overflow-hidden bg-background/50 backdrop-blur-sm">
        <div className="overflow-auto max-h-[calc(100vh-250px)] relative" ref={scrollContainerRef}>
          <Table className="border-collapse table-fixed w-full min-w-[1200px]">
            <TableHeader className="sticky top-0 z-20 bg-background/95 backdrop-blur-sm">
              <TableRow className="hover:bg-transparent border-b border-border/50">
                <TableHead className="w-[150px] sticky left-0 z-30 bg-background/95 border-r border-border/50 font-bold text-center">
                  딜러 성함
                </TableHead>
                {timeSlots.map((slot) => (
                  <TableHead 
                    key={slot} 
                    className={cn(
                      "w-[120px] text-center px-1 border-r border-border/20 transition-colors",
                      currentSlot === slot && "bg-primary/10 text-primary font-bold"
                    )}
                  >
                    <div className="flex flex-col items-center gap-1">
                      <Clock className="w-3 h-3 opacity-50" />
                      {slot}
                    </div>
                  </TableHead>
                ))}
                <TableHead className="w-[100px] text-center font-bold border-l border-border/50 bg-background/95">
                  근무 시간
                </TableHead>
                <TableHead className="w-[120px] text-center font-bold bg-background/95">
                  예상 급여
                </TableHead>
                <TableHead className="w-[150px] text-center font-bold bg-background/95">
                  익일 출근
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dealers.map((dealer) => {
                const payInfo = getDealerPayInfo(dealer.id);
                return (
                  <TableRow key={dealer.id} className="hover:bg-muted/30 transition-colors border-b border-border/20">
                    <TableCell className="sticky left-0 z-10 bg-background/95 border-r border-border/50 font-medium text-center shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                      {dealer.username}
                    </TableCell>
                    {timeSlots.map((slot) => (
                      <TableCell 
                        key={`${dealer.id}-${slot}`} 
                        className={cn(
                          "p-1 border-r border-border/10",
                          currentSlot === slot && "bg-primary/5"
                        )}
                      >
                        <Select
                          value={grid[slot]?.[dealer.id.toString()] || "None"}
                          onValueChange={(val) => handleCellChange(slot, dealer.id, val)}
                        >
                          <SelectTrigger className="h-8 text-xs border-transparent hover:border-border/50 bg-transparent focus:ring-1 focus:ring-primary/30">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {TABLE_OPTIONS.map(opt => (
                              <SelectItem key={opt} value={opt} className="text-xs">
                                {opt}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                    ))}
                    <TableCell className="text-center font-mono text-sm border-l border-border/50 bg-background/30">
                      {payInfo.hours}h
                    </TableCell>
                    <TableCell className="text-center font-mono text-sm bg-background/30 text-emerald-600 dark:text-emerald-400">
                      ₩{parseInt(payInfo.pay).toLocaleString()}
                    </TableCell>
                    <TableCell className="p-1 bg-background/30">
                      <Input 
                        type="time" 
                        className="h-8 text-xs bg-transparent border-transparent hover:border-border/50 focus-visible:ring-1 focus-visible:ring-primary/30"
                        defaultValue={dealer.nextCheckIn ? format(new Date(dealer.nextCheckIn), "HH:mm") : ""}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
                    <Clock className="h-4 w-4" />
                    <span className="text-[10px] uppercase tracking-wider">Time Slot</span>
                  </div>
                </TableHead>
                {dealers.map(dealer => (
                  <TableHead key={dealer.id} className="min-w-[150px] text-center font-bold border-r border-slate-200 text-slate-700">
                    {dealer.username}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {timeSlots.map((time) => {
                const isCurrent = time === currentSlot;
                return (
                  <TableRow 
                    key={time} 
                    className={cn(
                      "transition-colors border-b border-slate-100",
                      isCurrent ? "bg-blue-50/80 ring-1 ring-blue-200 ring-inset" : "hover:bg-slate-50/50"
                    )}
                  >
                    <TableCell className={cn(
                      "sticky left-0 z-10 font-mono text-center border-r border-slate-200 font-bold transition-colors",
                      isCurrent ? "bg-blue-100 text-blue-700" : "bg-slate-50 text-slate-500"
                    )}>
                      {time}
                    </TableCell>
                    {dealers.map(dealer => {
                      const val = grid[time]?.[dealer.id] || "";
                      return (
                        <TableCell key={`${time}-${dealer.id}`} className="p-0 border-r border-slate-100 group">
                          <Select
                            value={val}
                            onValueChange={(newVal) => handleCellChange(time, dealer.id, newVal)}
                          >
                            <SelectTrigger className={cn(
                              "w-full h-12 border-none rounded-none bg-transparent hover:bg-white focus:ring-2 focus:ring-blue-400 focus:ring-inset transition-all text-center justify-center",
                              val === "Break" || val === "Meal" ? "text-slate-400 italic" : "font-medium text-slate-700",
                              isCurrent && "bg-transparent"
                            )}>
                              <SelectValue placeholder="-" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="-">-</SelectItem>
                              {TABLE_OPTIONS.map(opt => (
                                <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                      );
                    })}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
