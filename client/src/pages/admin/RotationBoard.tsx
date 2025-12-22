import { useState, useMemo, useEffect } from "react";
import { useUsers, useSchedule, useUpdateSchedule } from "@/hooks/use-data";
import { format, addMinutes, startOfDay, setHours, setMinutes } from "date-fns";
import { ko } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loader2, Save, Calendar as CalendarIcon, Clock } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

const START_HOUR = 14; // 2 PM start
const END_HOUR = 26; // 2 AM next day
const INTERVAL_MIN = 20;

const TABLE_OPTIONS = [
  "Baccarat-1", "Baccarat-2", "Baccarat-3", 
  "Blackjack-1", "Roulette-1", 
  "Break", "Meal"
];

export default function RotationBoard() {
  const [date, setDate] = useState<Date>(new Date());
  const dateStr = format(date, "yyyy-MM-dd");
  
  const { data: users, isLoading: usersLoading } = useUsers();
  const { data: scheduleData, isLoading: scheduleLoading } = useSchedule(dateStr);
  const { mutate: updateSchedule, isPending: isSaving } = useUpdateSchedule();

  const [grid, setGrid] = useState<Record<string, Record<string, string>>>({});
  const [currentTime, setCurrentTime] = useState(new Date());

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
        [dealerId]: value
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
          <p className="text-muted-foreground">시간별 딜러 배정을 관리합니다 (실시간 동기화)</p>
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

      <Card className="border-border/50 shadow-xl overflow-hidden bg-white">
        <div className="overflow-auto max-h-[calc(100vh-250px)]">
          <Table className="border-collapse">
            <TableHeader className="sticky top-0 z-20 bg-slate-50 border-b-2 border-slate-200">
              <TableRow className="hover:bg-transparent">
                <TableHead className="sticky left-0 z-30 bg-slate-100 border-r border-slate-200 min-w-[120px] text-center font-bold text-slate-700">
                  <div className="flex flex-col items-center gap-1">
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
