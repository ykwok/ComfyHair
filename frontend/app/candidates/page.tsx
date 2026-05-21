"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CandidateTable } from "@/components/candidate-table";
import { fetchCandidates, updateFollowUpStatus } from "@/lib/api";
import type { FollowUpStatus } from "@/types";
import { toast } from "sonner";

export default function CandidatesPage() {
  const queryClient = useQueryClient();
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

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">候选人列表</h1>
        <p className="text-sm text-muted-foreground mt-1">查看、筛选和管理所有候选人</p>
      </div>

      <Card className="shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">全部候选人</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <CandidateTable
              candidates={candidates ?? []}
              onStatusChange={(id, status) => statusMutation.mutate({ id, status })}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
