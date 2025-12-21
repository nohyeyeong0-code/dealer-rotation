import { useUsers, useWorkLogs } from "@/hooks/use-data";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

export default function DealerManager() {
  const { data: users, isLoading: uLoading } = useUsers();
  const { data: workLogs, isLoading: wLoading } = useWorkLogs();

  const dealers = users?.filter(u => u.role === 'dealer') || [];

  if (uLoading || wLoading) return <div className="flex justify-center p-20"><Loader2 className="animate-spin w-8 h-8 text-primary" /></div>;

  // Simple aggregation for chart (Total hours worked per dealer)
  const stats = dealers.map(dealer => {
    const dealerLogs = workLogs?.filter(log => log.dealerId === dealer.id) || [];
    const totalHours = dealerLogs.reduce((acc, log) => acc + Number(log.totalHours || 0), 0);
    return {
      name: dealer.username,
      hours: totalHours,
      pay: totalHours * (dealer.hourlyRate || 0)
    };
  });

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold font-display">딜러 관리</h2>
        <p className="text-muted-foreground">딜러 목록 및 근무 현황 요약</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {dealers.map(dealer => {
          const stat = stats.find(s => s.name === dealer.username);
          return (
            <Card key={dealer.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-center gap-4 pb-2">
                <Avatar className="h-12 w-12 border-2 border-primary/10">
                  <AvatarFallback className="bg-primary/5 text-primary font-bold">
                    {dealer.username.substring(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <CardTitle className="text-lg">{dealer.username}</CardTitle>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="secondary" className="text-xs font-normal">
                      시급: {dealer.hourlyRate?.toLocaleString()}원
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4 mt-2">
                  <div className="bg-muted/40 p-3 rounded-lg">
                    <p className="text-xs text-muted-foreground">총 근무 시간</p>
                    <p className="text-xl font-bold mt-1">{stat?.hours.toFixed(1)}h</p>
                  </div>
                  <div className="bg-muted/40 p-3 rounded-lg">
                    <p className="text-xs text-muted-foreground">예상 급여</p>
                    <p className="text-xl font-bold mt-1 text-primary">
                      {stat?.pay.toLocaleString()}원
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>근무 시간 통계</CardTitle>
        </CardHeader>
        <CardContent className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats}>
              <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => `${val}h`} />
              <Tooltip 
                cursor={{ fill: 'transparent' }}
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
              />
              <Bar dataKey="hours" radius={[4, 4, 0, 0]}>
                {stats.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={`hsl(var(--primary) / ${0.5 + (index % 5) * 0.1})`} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
