"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { ScoreCard } from "@/components/score-card";
import { ConversationTimeline } from "@/components/conversation-timeline";
import { fetchCandidateById, fetchMessages } from "@/lib/api";
import { cn } from "@/lib/utils";
import { User, CalendarDays, Briefcase } from "lucide-react";

export default function CandidateDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const { data: candidate, isLoading: cLoading } = useQuery({
    queryKey: ["candidate", id],
    queryFn: () => fetchCandidateById(id),
    enabled: !!id,
  });

  const { data: messages, isLoading: mLoading } = useQuery({
    queryKey: ["messages", id],
    queryFn: () => fetchMessages(id),
    enabled: !!id,
  });

  const statusColor: Record<string, string> = {
    "未联系": "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
    "已打招呼": "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
    "已回复": "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
    "已忽略": "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300",
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">候选人详情</h1>
        <p className="text-sm text-muted-foreground mt-1">查看候选人完整信息与对话记录</p>
      </div>

      {cLoading ? (
        <Skeleton className="h-40 w-full" />
      ) : !candidate ? (
        <Card className="shadow-sm">
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            候选人不存在
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary shrink-0">
                  <User className="h-6 w-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-lg font-semibold">{candidate.name}</span>
                    <Badge variant="secondary" className={cn("text-[10px]", statusColor[candidate.followUpStatus])}>
                      {candidate.followUpStatus}
                    </Badge>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Briefcase className="h-3.5 w-3.5" />
                      {candidate.position}
                    </span>
                    <span className="flex items-center gap-1">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {candidate.createdAt}
                    </span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div
                    className={cn(
                      "text-2xl font-bold",
                      candidate.score >= 80 && "text-emerald-600 dark:text-emerald-400",
                      candidate.score >= 60 && candidate.score < 80 && "text-amber-600 dark:text-amber-400",
                      candidate.score < 60 && "text-red-600 dark:text-red-400"
                    )}
                  >
                    {candidate.score}
                  </div>
                  <div className="text-xs text-muted-foreground">AI 评分</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <ScoreCard
            score={candidate.score}
            matchedItems={candidate.matchedItems}
            missingItems={candidate.missingItems}
            aiReason={candidate.aiReason}
          />

          <Card className="shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">对话记录</CardTitle>
            </CardHeader>
            <CardContent>
              {mLoading ? (
                <div className="space-y-2">
                  {Array.from({ length: 2 }).map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full" />
                  ))}
                </div>
              ) : (
                <ConversationTimeline messages={messages ?? []} />
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
