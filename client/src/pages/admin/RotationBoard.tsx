import { useState, useMemo } from "react";
import { useUsers, useSchedule, useUpdateSchedule } from "@/hooks/use-data";
import { format, addMinutes, startOfDay, setHours, setMinutes } from "date-fns";
import { ko } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Loader2, Save, Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";

const START_HOUR = 14; // 2 PM start
const END_HOUR = 26; // 2 AM next day (represented as 26)
const INTERVAL_MIN = 20;

export default function RotationBoard() {
  const [date, setDate] = useState<Date>(new Date());
  const dateStr = format(date, "yyyy-MM-dd");
  
  const { data: users, isLoading: usersLoading } = useUsers();
  const { data: scheduleData, isLoading: scheduleLoading } = useSchedule(dateStr);
  const { mutate: updateSchedule, isPending: isSaving } = useUpdateSchedule();

  // Local state for grid edits before saving
  const [grid, setGrid] = useState<Record<string, Record<string, string>>>({});

  // Dealers only
  const dealers = useMemo(() => users?.filter(u => u.role === 'dealer') || [], [users]);

  // Generate time slots
  const timeSlots = useMemo(() => {
    const slots = [];
    let current = setMinutes(setHours(startOfDay(date), START_HOUR), 0);
    const end = setMinutes(setHours(startOfDay(date), END_HOUR), 0); // Handles next day logic simply by hours > 24 if needed, but here simple loop

    // Simple loop 14:00 to 02:00 (next day)
    // 12 hours * 3 slots/hr = 36 slots
    for (let i = 0; i < (END_HOUR - START_HOUR) * (60 / INTERVAL_MIN); i++) {
      slots.push(format(current, "HH:mm"));
      current = addMinutes(current, INTERVAL_MIN);
    }
    return slots;
  }, [date]);

  // Sync server data to local state on load
  useMemo(() => {
    if (scheduleData?.gridData) {
      setGrid(scheduleData.gridData as Record<string, Record<string, string>>);
    } else {
      setGrid({});
    }
  }, [scheduleData]);

  const handleCellChange = (time: string, dealerId: number, value: string) => {
    setGrid(prev => ({
      ...prev,
      [time]: {
        ...(prev[time] || {}),
        [dealerId]: value
      }
    }));
  };

  const handleSave = () => {
    updateSchedule({
      date: dateStr,
      gridData: grid
    });
  };

  if (usersLoading) return <div className="flex justify-center p-20"><Loader2 className="animate-spin w-8 h-8 text-primary" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold font-display">로테이션 보드</h2>
          <p className="text-muted-foreground">딜러별 테이블 배정을 관리합니다.</p>
        </div>
        
        <div className="flex items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="w-[240px] justify-start text-left font-normal">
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
          
          <Button onClick={handleSave} disabled={isSaving} className="shadow-lg shadow-primary/25">
            {isSaving ? <Loader2 className="animate-spin mr-2 w-4 h-4" /> : <Save className="mr-2 w-4 h-4" />}
            저장하기
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden border-border/50 shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/50 border-b border-border">
                <th className="sticky left-0 bg-muted/95 backdrop-blur z-10 p-4 text-left font-medium w-24 border-r border-border">시간</th>
                {dealers.map(dealer => (
                  <th key={dealer.id} className="p-4 font-semibold text-center min-w-[100px]">
                    {dealer.username}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {timeSlots.map((time) => (
                <tr key={time} className="group hover:bg-muted/30 transition-colors border-b border-border/50">
                  <td className="sticky left-0 bg-background/95 backdrop-blur group-hover:bg-muted/30 z-10 p-3 font-mono text-center border-r border-border font-medium text-muted-foreground">
                    {time}
                  </td>
                  {dealers.map(dealer => {
                    const val = grid[time]?.[dealer.id] || "";
                    return (
                      <td key={`${time}-${dealer.id}`} className="p-1 min-w-[100px]">
                        <input
                          className="w-full h-9 px-2 text-center rounded bg-transparent hover:bg-white focus:bg-white border border-transparent focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all outline-none"
                          value={val}
                          onChange={(e) => handleCellChange(time, dealer.id, e.target.value)}
                          placeholder="-"
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
