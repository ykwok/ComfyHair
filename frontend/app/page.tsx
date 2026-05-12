"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { UploadZone } from "@/components/upload-zone";
import { HairstyleSelector } from "@/components/hairstyle-selector";
import {
  createGeneration,
  pollGeneration,
  type GenerationTask,
} from "@/lib/api";
import { handleApiError } from "@/lib/toast-error";
import { toast } from "sonner";

export default function UploadPage() {
  const router = useRouter();
  const [image, setImage] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [selectedHairstyles, setSelectedHairstyles] = useState<string[]>([]);
  const [generating, setGenerating] = useState(false);
  const [progressMsg, setProgressMsg] = useState("");

  const handleImageChange = (img: string | null, f: File | null) => {
    setImage(img);
    setFile(f);
  };

  const getProgressText = (task: GenerationTask): string => {
    if (task.message) return task.message;
    if (task.progress !== undefined) {
      if (task.progress < 30) return `正在分析人脸... ${task.progress}%`;
      if (task.progress < 70) return `正在生成发型... ${task.progress}%`;
      return `正在撰写点评... ${task.progress}%`;
    }
    if (task.status === "pending") return "排队中...";
    if (task.status === "running") return "生成中...";
    return "处理中...";
  };

  const handleGenerate = async () => {
    if (!file) {
      toast.error("请先上传照片");
      return;
    }
    if (selectedHairstyles.length === 0) {
      toast.error("请至少选择一款发型");
      return;
    }

    setGenerating(true);
    setProgressMsg("正在提交任务...");

    try {
      const { task_id } = await createGeneration(file, selectedHairstyles);
      toast.success("任务已创建，开始生成...");

      await pollGeneration(task_id, {
        interval: 2000,
        onProgress: (task) => {
          setProgressMsg(getProgressText(task));
        },
      });

      toast.success("生成完成！");
      router.push(`/result?task_id=${task_id}`);
    } catch (err) {
      handleApiError(err, "生成失败，请重试");
      setGenerating(false);
      setProgressMsg("");
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">AI 发型试戴</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          上传你的照片，AI 为你试戴多款发型，还能看不同大模型的专业点评
        </p>
      </div>

      <div className="space-y-6">
        <Card className={generating ? "opacity-60 pointer-events-none" : undefined}>
          <CardHeader>
            <CardTitle className="text-base">1. 上传照片</CardTitle>
            <CardDescription>支持拖拽、点击、粘贴三种上传方式</CardDescription>
          </CardHeader>
          <CardContent>
            <UploadZone image={image} file={file} onImageChange={handleImageChange} />
          </CardContent>
        </Card>

        <Card className={generating ? "opacity-60 pointer-events-none" : undefined}>
          <CardHeader>
            <CardTitle className="text-base">2. 选择发型</CardTitle>
            <CardDescription>
              已选择 {selectedHairstyles.length} 款发型
            </CardDescription>
          </CardHeader>
          <CardContent>
            <HairstyleSelector
              selected={selectedHairstyles}
              onChange={setSelectedHairstyles}
            />
          </CardContent>
        </Card>

        <Button
          size="lg"
          className="w-full"
          disabled={!image || selectedHairstyles.length === 0 || generating}
          onClick={handleGenerate}
        >
          {generating ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {progressMsg || "生成中..."}
            </>
          ) : (
            <>
              <Sparkles className="mr-2 h-4 w-4" />
              生成发型效果
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
