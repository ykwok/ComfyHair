"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { CompetencyEditor } from "@/components/competency-editor";
import { fetchJobs } from "@/lib/api";
import type { JobPosition, CompetencyItem } from "@/types";
import { Briefcase, ChevronRight, Plus, Pencil } from "lucide-react";

export default function JobsPage() {
  const queryClient = useQueryClient();
  const { data: jobs, isLoading } = useQuery({ queryKey: ["jobs"], queryFn: fetchJobs });
  const [editingJob, setEditingJob] = useState<JobPosition | null>(null);
  const [competencies, setCompetencies] = useState<CompetencyItem[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);

  const saveMutation = useMutation({
    mutationFn: async (_job: JobPosition) => {
      await new Promise((r) => setTimeout(r, 500));
      return _job;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      setDialogOpen(false);
      setEditingJob(null);
    },
  });

  const openEdit = (job: JobPosition) => {
    setEditingJob(job);
    setCompetencies(job.competencies.map((c) => ({ ...c })));
    setDialogOpen(true);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">岗位管理</h1>
          <p className="text-sm text-muted-foreground mt-1">管理岗位与能力模型配置</p>
        </div>
        <Button size="sm" disabled>
          <Plus className="mr-2 h-4 w-4" />
          新增岗位
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : jobs && jobs.length > 0 ? (
        <div className="space-y-3">
          {jobs.map((job) => (
            <Card key={job.id} className="shadow-sm">
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Briefcase className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-medium">{job.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {job.department} · {job.competencies.length} 项能力要求
                    </div>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => openEdit(job)}>
                  <Pencil className="mr-1 h-4 w-4" />
                  编辑模型
                  <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="shadow-sm">
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            暂无岗位数据
          </CardContent>
        </Card>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base">
              编辑能力模型 — {editingJob?.title}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <CardDescription>
              配置该岗位的能力项、类型（硬性要求/加分项）及权重。
            </CardDescription>
            <CompetencyEditor items={competencies} onChange={setCompetencies} />
            <Button
              className="w-full"
              onClick={() => {
                if (editingJob) {
                  saveMutation.mutate({ ...editingJob, competencies });
                }
              }}
              disabled={saveMutation.isPending}
            >
              {saveMutation.isPending ? "保存中..." : "保存配置"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
