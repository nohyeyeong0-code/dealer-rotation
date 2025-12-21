import { useAlerts, useResolveAlert, useUsers } from "@/hooks/use-data";
import { formatDistanceToNow } from "date-fns";
import { ko } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Alerts() {
  const { data: alerts, isLoading } = useAlerts();
  const { data: users } = useUsers();
  const { mutate: resolve, isPending: isResolving } = useResolveAlert();

  const getDealerName = (id: number) => users?.find(u => u.id === id)?.username || "Unknown";

  if (isLoading) return <div className="flex justify-center p-20"><Loader2 className="animate-spin w-8 h-8 text-primary" /></div>;

  const pendingAlerts = alerts?.filter(a => a.status === 'pending') || [];
  const resolvedAlerts = alerts?.filter(a => a.status === 'resolved') || [];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold font-display text-destructive flex items-center gap-3">
          <AlertTriangle className="animate-pulse" />
          SOS 알림 ({pendingAlerts.length})
        </h2>
        <p className="text-muted-foreground">딜러들의 긴급 요청 사항입니다.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {pendingAlerts.length === 0 && (
          <div className="col-span-full p-12 text-center border-2 border-dashed border-border rounded-xl">
            <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium">현재 대기중인 알림이 없습니다</h3>
            <p className="text-muted-foreground">모든 요청이 처리되었습니다.</p>
          </div>
        )}

        {pendingAlerts.map(alert => (
          <Card key={alert.id} className="relative overflow-hidden border-destructive/50 shadow-lg shadow-destructive/10 animate-in zoom-in-95 duration-300">
            <div className="absolute top-0 left-0 w-1 h-full bg-destructive" />
            <div className="p-6 space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-xl font-bold">{getDealerName(alert.senderId)}</h3>
                  <p className="text-sm text-destructive font-medium flex items-center gap-1 mt-1">
                    <AlertTriangle size={14} />
                    테이블: {alert.tableId || "미지정"}
                  </p>
                </div>
                <span className="text-xs font-mono text-muted-foreground bg-muted px-2 py-1 rounded">
                  {formatDistanceToNow(new Date(alert.createdAt || ""), { addSuffix: true, locale: ko })}
                </span>
              </div>
              
              <Button 
                onClick={() => resolve(alert.id)} 
                disabled={isResolving}
                className="w-full bg-destructive text-white hover:bg-destructive/90 shadow-md shadow-destructive/20"
              >
                {isResolving ? <Loader2 className="animate-spin mr-2 w-4 h-4" /> : <CheckCircle2 className="mr-2 w-4 h-4" />}
                처리 완료하기
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {resolvedAlerts.length > 0 && (
        <div className="mt-12 opacity-60 hover:opacity-100 transition-opacity">
          <h3 className="text-lg font-semibold mb-4 text-muted-foreground">최근 처리된 알림</h3>
          <div className="space-y-2">
            {resolvedAlerts.slice(0, 5).map(alert => (
              <div key={alert.id} className="flex items-center justify-between p-3 bg-muted/30 rounded border border-border">
                <div className="flex items-center gap-3">
                  <CheckCircle2 size={16} className="text-green-500" />
                  <span className="font-medium">{getDealerName(alert.senderId)}</span>
                  <span className="text-sm text-muted-foreground">테이블: {alert.tableId}</span>
                </div>
                <span className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(alert.createdAt || ""), { addSuffix: true, locale: ko })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
