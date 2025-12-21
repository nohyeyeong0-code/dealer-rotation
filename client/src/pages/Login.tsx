import { useState } from "react";
import { useLocation } from "wouter";
import { useLogin } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

export default function Login() {
  const [username, setUsername] = useState("");
  const [, setLocation] = useLocation();
  const { mutate: login, isPending } = useLogin();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;

    login({ username }, {
      onSuccess: (user) => {
        if (user.role === 'admin') {
          setLocation("/admin/dashboard");
        } else {
          setLocation("/dashboard");
        }
      }
    });
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="mb-8 text-center space-y-2">
        <h1 className="text-4xl font-bold font-display bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
          DEALER PRO
        </h1>
        <p className="text-muted-foreground">로테이션 관리 및 근태 확인 시스템</p>
      </div>
      
      <Card className="border-border/50 shadow-xl shadow-primary/5">
        <CardHeader>
          <CardTitle>로그인</CardTitle>
          <CardDescription>아이디를 입력하여 접속하세요.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="username" className="text-sm font-medium">사용자 아이디</label>
              <Input
                id="username"
                placeholder="예: admin 또는 딜러 아이디"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={isPending}
                className="h-12"
              />
            </div>
            
            <Button 
              type="submit" 
              className="w-full h-12 text-lg font-semibold shadow-lg shadow-primary/20" 
              disabled={isPending || !username}
            >
              {isPending ? <Loader2 className="animate-spin mr-2" /> : "접속하기"}
            </Button>
            
            <div className="text-xs text-center text-muted-foreground pt-4">
              * 테스트 계정: 'admin' (관리자), 'dealer1' (딜러)
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
