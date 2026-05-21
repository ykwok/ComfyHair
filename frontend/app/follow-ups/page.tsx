"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select } from "@/components/ui/select";
import { fetchCandidates, updateFollowUpStatus } from "@/lib/api";
import type { Candidate, FollowUpStatus } from "@/types";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { MessageSquareText, RefreshCcw, Lightbulb } from "lucide-react";

const statusColor: Record<FollowUpStatus, string> = {
  "未联系": "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  "已打招呼": "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  "已回复": "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
  "已忽略": "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300",
};

function FollowUpSuggestion({ candidate }: { candidate: Candidate }) {
  let suggestion = "";
  if (candidate.followUpStatus === "未联系") {
    suggestion = "建议尽快发送首条打招呼消息，突出岗位匹配点。";
  } else if (candidate.followUpStatus === "已打招呼") {
    suggestion = "已发送消息但未收到回复，建议 2-3 天后发送温和的二次跟进。";
  } else if (candidate.followUpStatus === "已回复") {
    suggestion = "候选人已回复，建议及时安排电话沟通或面试。";
  } else {
    suggestion = "候选人已标记为忽略，可归档处理。";
  }

  return (
    <div className="flex items-start gap-2 text-xs text-muted-foreground mt-1">
      <Lightbulb className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-500" />
      <span>{suggestion}</span>
    </div>
  );
}

export default function FollowUpsPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data: candidates, isLoading } = useQuery({
    queryKey: ["candidates"],
    queryFn: fetchCandidates,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: FollowUpStatus }) =>
      updateFollowUpStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["candidates"] });
      toast.success("状态已更新");
    },
    onError: () => {
      toast.error("更新失败");
    },
  });

  const filtered = (candidates ?? []).filter((c) =>
    statusFilter === "all" ? true : c.followUpStatus === statusFilter
  );

  const stats = {
    total: candidates?.length ?? 0,
    未联系: candidates?.filter((c) => c.followUpStatus === "未联系").length ?? 0,
    已打招呼: candidates?.filter((c) => c.followUpStatus === "已打招呼").length ?? 0,
    已回复: candidates?.filter((c) => c.followUpStatus === "已回复").length ?? 0,
    已忽略: candidates?.filter((c) => c.followUpStatus === "已忽略").length ?? 0,
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">跟进管理</h1>
        <p className="text-sm text-muted-foreground mt-1">管理候选人跟进状态与二次跟进建议</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {(["未联系", "已打招呼", "已回复", "已忽略"] as FollowUpStatus[]).map((s) => (
          <Card
            key={s}
            className={cn(
              "shadow-sm cursor-pointer transition-colors",
              statusFilter === s && "ring-1 ring-primary"
            )}
            onClick={() => setStatusFilter(statusFilter === s ? "all" : s)}
          >
            <CardContent className="p-3">
              <div className="text-xs text-muted-foreground">{s}</div>
              <div className="text-xl font-bold mt-1">{stats[s]}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="shadow-sm">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">候选人跟进</CardTitle>
            <div className="flex items-center gap-2">
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-8 text-xs w-32"
              >
                <option value="all">全部状态</option>
                <option value="未联系">未联系</option>
                <option value="已打招呼">已打招呼</option>
                <option value="已回复">已回复</option>
                <option value="已忽略">已忽略</option>
              </Select>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => queryClient.invalidateQueries({ queryKey: ["candidates"] })}
              >
                <RefreshCcw className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center text-sm text-muted-foreground py-8">
              暂无符合条件的候选人
            </div>
          ) : (
            filtered.map((c) => (
              <Card key={c.id} className="shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium">{c.name}</span>
                        <Badge
                          variant="secondary"
                          className={cn("text-[10px]", statusColor[c.followUpStatus])}
                        >
                          {c.followUpStatus}
                        </Badge>
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {c.position} · 评分 {c.score}
                      </div>
                      <FollowUpSuggestion candidate={c} />
                    </div>
                    <Select
                      value={c.followUpStatus}
                      onChange={(e) =>
                        statusMutation.mutate({ id: c.id, status: e.target.value as FollowUpStatus })
                      }
                      className="h-8 text-xs w-28 shrink-0"
                    >
                      <option value="未联系">未联系</option>
                      <option value="已打招呼">已打招呼</option>
                      <option value="已回复">已回复</option>
                      <option value="已忽略">已忽略</option>
                    </Select>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
