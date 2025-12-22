import { useState, useMemo, useEffect } from "react";
import { useUsers, useSchedule, useUpdateSchedule } from "@/hooks/use-data";
import { format, addMinutes, startOfDay, setHours, setMinutes, isSameMinute } from "date-fns";
import { ko } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loader2, Save, Calendar as CalendarIcon } from "lucide-react";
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
    // Real-time sync requirement: trigger update immediately
    updateSchedule({
      date: dateStr,
      gridData: newGrid
    });
  };

  const handleSave = () => {
    updateSchedule({
      date: dateStr,
      gridData: grid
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
          <h2 className="text-3xl font-bold font-display">로테이션 보드</h2>
          <p className="text-muted-foreground">딜러별 테이블 배정을 실시간으로 관리합니다.</p>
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
          
          <Button onClick={handleSave} disabled={isSaving} className="shadow-lg shadow-primary/20">
            {isSaving ? <Loader2 className="animate-spin mr-2 w-4 h-4" /> : <Save className="mr-2 w-4 h-4" />}
            수동 저장
          </Button>
        </div>
      </div>

      <Card className="border-border/50 shadow-xl overflow-hidden">
        <div className="overflow-auto max-h-[calc(100vh-300px)]">
          <Table className="border-collapse">
            <TableHeader className="sticky top-0 z-20 bg-muted/95 backdrop-blur shadow-sm">
              <TableRow className="hover:bg-transparent border-b-2">
                <TableHead className="sticky left-0 z-30 bg-muted/95 backdrop-blur-sm border-r border-border min-w-[100px] text-center font-bold">
                  시간 / 딜러
                </TableHead>
                {dealers.map(dealer => (
                  <TableHead key={dealer.id} className="min-w-[140px] text-center font-bold border-r border-border">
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
                      "transition-colors border-b",
                      isCurrent ? "bg-primary/5 hover:bg-primary/10" : "hover:bg-muted/30"
                    )}
                  >
                    <TableCell className={cn(
                      "sticky left-0 z-10 font-mono text-center border-r border-border font-medium transition-colors",
                      isCurrent ? "bg-primary/10 text-primary" : "bg-background/95 backdrop-blur text-muted-foreground"
                    )}>
                      {time}
                    </TableCell>
                    {dealers.map(dealer => {
                      const val = grid[time]?.[dealer.id] || "";
                      return (
                        <TableCell key={`${time}-${dealer.id}`} className="p-1 border-r border-border">
                          <Select
                            value={val}
                            onValueChange={(newVal) => handleCellChange(time, dealer.id, newVal)}
                          >
                            <SelectTrigger className={cn(
                              "w-full h-9 border-none bg-transparent hover:bg-white/50 focus:ring-1 focus:ring-primary/30 transition-all",
                              val === "Break" || val === "Meal" ? "text-muted-foreground italic" : "font-medium"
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
