import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type InsertSchedule, type InsertAlert, type InsertWorkLog } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

// === USERS ===
export function useUsers() {
  return useQuery({
    queryKey: [api.users.list.path],
    queryFn: async () => {
      const res = await fetch(api.users.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch users");
      return api.users.list.responses[200].parse(await res.json());
    },
  });
}

// === SCHEDULES ===
export function useSchedule(date: string) {
  return useQuery({
    queryKey: [api.schedules.get.path, date],
    queryFn: async () => {
      const url = buildUrl(api.schedules.get.path, { date });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch schedule");
      return api.schedules.get.responses[200].parse(await res.json());
    },
  });
}

export function useUpdateSchedule() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertSchedule) => {
      const res = await fetch(api.schedules.upsert.path, {
        method: api.schedules.upsert.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to update schedule");
      return api.schedules.upsert.responses[200].parse(await res.json());
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.schedules.get.path, data.date] });
      toast({ title: "저장 완료", description: "로테이션 일정이 저장되었습니다." });
    },
    onError: () => {
      toast({ title: "오류 발생", description: "저장 중 문제가 발생했습니다.", variant: "destructive" });
    },
  });
}

// === WORK LOGS ===
export function useWorkLogs() {
  return useQuery({
    queryKey: [api.workLogs.list.path],
    queryFn: async () => {
      const res = await fetch(api.workLogs.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch work logs");
      return api.workLogs.list.responses[200].parse(await res.json());
    },
  });
}

export function useCheckInOut() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: { dealerId: number; type: "check_in" | "check_out" }) => {
      const res = await fetch(api.workLogs.checkInOut.path, {
        method: api.workLogs.checkInOut.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to update status");
      return api.workLogs.checkInOut.responses[200].parse(await res.json());
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.workLogs.list.path] });
      const msg = variables.type === "check_in" ? "출근 처리되었습니다." : "퇴근 처리되었습니다.";
      toast({ title: "성공", description: msg });
    },
    onError: (err) => {
      toast({ title: "오류", description: "처리 중 문제가 발생했습니다.", variant: "destructive" });
    },
  });
}

// === ALERTS (SOS) ===
export function useAlerts() {
  return useQuery({
    queryKey: [api.alerts.list.path],
    queryFn: async () => {
      const res = await fetch(api.alerts.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch alerts");
      return api.alerts.list.responses[200].parse(await res.json());
    },
    refetchInterval: 5000, // Poll every 5s for new SOS
  });
}

export function useCreateAlert() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertAlert) => {
      const res = await fetch(api.alerts.create.path, {
        method: api.alerts.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to send alert");
      return api.alerts.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.alerts.list.path] });
      toast({ title: "SOS 전송됨", description: "관리자에게 알림을 보냈습니다.", variant: "destructive" });
    },
  });
}

export function useResolveAlert() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.alerts.resolve.path, { id });
      const res = await fetch(url, { method: api.alerts.resolve.method, credentials: "include" });
      if (!res.ok) throw new Error("Failed to resolve alert");
      return api.alerts.resolve.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.alerts.list.path] });
      toast({ title: "처리 완료", description: "알림이 해결됨으로 표시되었습니다." });
    },
  });
}
