"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchDashboardStats, fetchRecentCandidates } from "@/lib/api";
import {
  ClipboardList,
  TrendingUp,
  MessageSquareWarning,
  Star,
  ArrowRight,
  UserPlus,
  Users,
  Briefcase,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function DashboardPage() {
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: fetchDashboardStats,
  });

  const { data: recent, isLoading: recentLoading } = useQuery({
    queryKey: ["recent-candidates"],
    queryFn: () => fetchRecentCandidates(5),
  });

  const statCards = [
    {
      label: "今日处理",
      value: stats?.todayProcessed ?? 0,
      icon: ClipboardList,
      color: "text-blue-600 dark:text-blue-400",
      bg: "bg-blue-50 dark:bg-blue-950",
    },
    {
      label: "今日平均分",
      value: stats?.todayScoreAvg ?? 0,
      suffix: "分",
      icon: TrendingUp,
      color: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-50 dark:bg-emerald-950",
    },
    {
      label: "待跟进",
      value: stats?.pendingFollowUps ?? 0,
      icon: MessageSquareWarning,
      color: "text-amber-600 dark:text-amber-400",
      bg: "bg-amber-50 dark:bg-amber-950",
    },
    {
      label: "高分候选人",
      value: stats?.highScoreCandidates ?? 0,
      icon: Star,
      color: "text-purple-600 dark:text-purple-400",
      bg: "bg-purple-50 dark:bg-purple-950",
    },
  ];

  const quickActions = [
    { label: "新增候选人", href: "/candidates/new", icon: UserPlus },
    { label: "查看候选人", href: "/candidates", icon: Users },
    { label: "岗位管理", href: "/jobs", icon: Briefcase },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">工作台</h1>
        <p className="text-sm text-muted-foreground mt-1">今日概览与快捷入口</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s) => (
          <Card key={s.label} className="shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className={cn("flex h-9 w-9 items-center justify-center rounded-lg", s.bg)}>
                  <s.icon className={cn("h-5 w-5", s.color)} />
                </div>
              </div>
              <div className="mt-3">
                {statsLoading ? (
                  <Skeleton className="h-7 w-16" />
                ) : (
                  <div className="text-2xl font-bold">
                    {s.value}
                    {s.suffix && <span className="text-sm font-normal text-muted-foreground ml-0.5">{s.suffix}</span>}
                  </div>
                )}
                <div className="text-xs text-muted-foreground mt-0.5">{s.label}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {quickActions.map((action) => (
          <Link key={action.href} href={action.href}>
            <Card className="shadow-sm hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <action.icon className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-medium">{action.label}</div>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Card className="shadow-sm">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">最近处理候选人</CardTitle>
            <Link href="/candidates">
              <Button variant="ghost" size="sm">
                查看全部
                <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {recentLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : recent && recent.length > 0 ? (
            <div className="divide-y">
              {recent.map((c) => (
                <div key={c.id} className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-xs font-medium">
                      {c.name.charAt(0)}
                    </div>
                    <div>
                      <div className="text-sm font-medium">{c.name}</div>
                      <div className="text-xs text-muted-foreground">{c.position}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "text-sm font-semibold",
                        c.score >= 80 && "text-emerald-600 dark:text-emerald-400",
                        c.score >= 60 && c.score < 80 && "text-amber-600 dark:text-amber-400",
                        c.score < 60 && "text-red-600 dark:text-red-400"
                      )}
                    >
                      {c.score} 分
                    </span>
                    <span className="text-xs text-muted-foreground">{c.followUpStatus}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-sm text-muted-foreground py-8">暂无数据</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
