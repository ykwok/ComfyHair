"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Share2, RotateCcw, Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResultGrid } from "@/components/result-grid";
import {
  getGeneration,
  createShare,
  type GenerationTask,
} from "@/lib/api";
import { handleApiError } from "@/lib/toast-error";
import { toast } from "sonner";

function ResultPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const taskId = searchParams.get("task_id");

  const [task, setTask] = useState<GenerationTask | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!taskId) {
      router.replace("/");
      return;
    }

    let cancelled = false;

    async function fetchTask() {
      try {
        const data = await getGeneration(taskId!);
        if (!cancelled) {
          setTask(data);
        }
      } catch (err) {
        if (!cancelled) {
          handleApiError(err, "获取结果失败");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchTask();

    // If still running, poll lightly
    const interval = setInterval(async () => {
      try {
        const data = await getGeneration(taskId!);
        if (!cancelled) {
          setTask(data);
          if (data.status === "completed" || data.status === "failed") {
            clearInterval(interval);
          }
        }
      } catch {
        // ignore polling errors
      }
    }, 3000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [taskId, router]);

  const handleShare = async () => {
    if (!taskId) return;
    try {
      const { share_url } = await createShare(taskId);
      await navigator.clipboard.writeText(share_url);
      toast.success("分享链接已复制", { description: share_url });
    } catch (err) {
      handleApiError(err, "创建分享失败");
    }
  };

  if (!taskId) {
    return null;
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">发型试戴结果</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            基于你的照片，AI 为你生成了以下发型效果
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => router.push("/")}>
            <RotateCcw className="mr-2 h-4 w-4" />
            换发型
          </Button>
          <Button variant="outline" onClick={handleShare} disabled={!task || task.status !== "completed"}>
            <Share2 className="mr-2 h-4 w-4" />
            分享
          </Button>
        </div>
      </div>

      {loading && !task ? (
        <div className="flex h-64 flex-col items-center justify-center text-muted-foreground">
          <Loader2 className="mb-2 h-8 w-8 animate-spin" />
          <p>加载结果中...</p>
        </div>
      ) : task?.status === "failed" ? (
        <div className="flex h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-muted-foreground/30 text-muted-foreground">
          <p className="mb-2 text-lg font-medium">生成失败</p>
          <p className="mb-4 text-sm">{task.error || "请检查网络连接后重试"}</p>
          <Button onClick={() => router.push("/")}>
            <RotateCcw className="mr-2 h-4 w-4" />
            重新尝试
          </Button>
        </div>
      ) : (
        <ResultGrid task={task} />
      )}

      <div className="mt-10 flex justify-center">
        <Button size="lg" onClick={() => router.push("/")}>
          <Sparkles className="mr-2 h-4 w-4" />
          重新生成
        </Button>
      </div>
    </div>
  );
}

export default function ResultPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
          <div className="flex h-64 items-center justify-center text-muted-foreground">
            <Loader2 className="mr-2 h-6 w-6 animate-spin" />
            加载中...
          </div>
        </div>
      }
    >
      <ResultPageContent />
    </Suspense>
  );
}
