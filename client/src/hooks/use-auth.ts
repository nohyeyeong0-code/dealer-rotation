import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type User } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";
import { create } from "zustand";
import { persist } from "zustand/middleware";

// Client-side auth state for MVP (Real app would use HttpOnly cookies + /api/me)
interface AuthState {
  user: User | null;
  setUser: (user: User | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      setUser: (user) => set({ user }),
      logout: () => set({ user: null }),
    }),
    {
      name: "auth-storage",
    }
  )
);

export function useLogin() {
  const { toast } = useToast();
  const setUser = useAuthStore((state) => state.setUser);

  return useMutation({
    mutationFn: async ({ username }: { username: string }) => {
      const res = await fetch(api.users.login.path, {
        method: api.users.login.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
        credentials: "include",
      });
      
      if (!res.ok) {
        if (res.status === 401) throw new Error("사용자를 찾을 수 없습니다.");
        throw new Error("로그인 실패");
      }
      
      return api.users.login.responses[200].parse(await res.json());
    },
    onSuccess: (user) => {
      setUser(user);
      toast({
        title: "환영합니다!",
        description: `${user.username}님, 로그인 되었습니다.`,
      });
    },
    onError: (error) => {
      toast({
        title: "로그인 오류",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}
