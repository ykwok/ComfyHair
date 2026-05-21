"use client";

import { useCallback } from "react";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ScreenshotUploader } from "@/components/screenshot-uploader";
import { ScoreCard } from "@/components/score-card";
import { ScriptGenerator } from "@/components/script-generator";
import {
  useCandidateWizardStore,
} from "@/lib/store";
import {
  mockExtractFromScreenshot,
  mockScoreCandidate,
  mockGenerateScript,
} from "@/lib/api";
import { toast } from "sonner";
import {
  Upload,
  Loader2,
  Sparkles,
  MessageSquareText,
  CheckCircle2,
  ArrowRight,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";

const steps = [
  { id: 1, label: "上传截图", icon: Upload },
  { id: 2, label: "AI 打分", icon: Sparkles },
  { id: 3, label: "生成话术", icon: MessageSquareText },
];

export default function CandidateNewPage() {
  const {
    step,
    screenshotUrl,
    extractedData,
    scoreResult,
    scriptResult,
    processingStatus,
    setStep,
    setScreenshotUrl,
    setExtractedData,
    setScoreResult,
    setScriptResult,
    setProcessingStatus,
    reset,
  } = useCandidateWizardStore();

  const extractMutation = useMutation({
    mutationFn: async (file: File) => {
      setProcessingStatus("extracting");
      const data = await mockExtractFromScreenshot(file);
      setExtractedData(data);
      return data;
    },
    onSuccess: () => {
      setProcessingStatus("idle");
      setStep(2);
      toast.success("信息提取完成");
    },
    onError: () => {
      setProcessingStatus("idle");
      toast.error("提取失败，请重试");
    },
  });

  const scoreMutation = useMutation({
    mutationFn: async () => {
      setProcessingStatus("scoring");
      const result = await mockScoreCandidate(extractedData ?? {});
      setScoreResult(result);
      return result;
    },
    onSuccess: () => {
      setProcessingStatus("idle");
      setStep(3);
      toast.success("打分完成");
    },
    onError: () => {
      setProcessingStatus("idle");
      toast.error("打分失败，请重试");
    },
  });

  const scriptMutation = useMutation({
    mutationFn: async () => {
      setProcessingStatus("scripting");
      const result = await mockGenerateScript(extractedData ?? {});
      setScriptResult(result);
      return result;
    },
    onSuccess: () => {
      setProcessingStatus("done");
      toast.success("话术生成完成");
    },
    onError: () => {
      setProcessingStatus("idle");
      toast.error("话术生成失败，请重试");
    },
  });

  const handleImageChange = useCallback(
    (url: string | null, file?: File) => {
      setScreenshotUrl(url);
      if (url && file) {
        extractMutation.mutate(file);
      }
    },
    [extractMutation, setScreenshotUrl]
  );

  const statusLabel: Record<string, string> = {
    extracting: "AI 正在提取候选人信息...",
    scoring: "AI 正在打分评估...",
    scripting: "AI 正在生成话术...",
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">新增候选人</h1>
        <p className="text-sm text-muted-foreground mt-1">上传截图，AI 自动提取、打分并生成话术</p>
      </div>

      <div className="flex items-center gap-2">
        {steps.map((s, idx) => (
          <div key={s.id} className="flex items-center gap-2 flex-1">
            <div
              className={cn(
                "flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                step === s.id
                  ? "bg-primary text-primary-foreground"
                  : step > s.id
                  ? "bg-primary/10 text-primary"
                  : "bg-muted text-muted-foreground"
              )}
            >
              {step > s.id ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <s.icon className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">{s.label}</span>
            </div>
            {idx < steps.length - 1 && (
              <div
                className={cn(
                  "h-px flex-1",
                  step > s.id ? "bg-primary" : "bg-border"
                )}
              />
            )}
          </div>
        ))}
      </div>

      {processingStatus !== "idle" && processingStatus !== "done" && (
        <Card className="shadow-sm border-primary/20">
          <CardContent className="py-6 text-center space-y-3">
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />
            <p className="text-sm font-medium">{statusLabel[processingStatus]}</p>
            <Progress value={processingStatus === "extracting" ? 33 : processingStatus === "scoring" ? 66 : 90} />
          </CardContent>
        </Card>
      )}

      {step === 1 && (
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">上传候选人截图</CardTitle>
            <CardDescription>支持拖拽、点击、Ctrl+V 粘贴三种方式</CardDescription>
          </CardHeader>
          <CardContent>
            <ScreenshotUploader
              imageUrl={screenshotUrl}
              onImageChange={handleImageChange}
              uploading={extractMutation.isPending}
              progress={extractMutation.isPending ? 40 : 0}
            />
          </CardContent>
        </Card>
      )}

      {step >= 2 && extractedData && (
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">提取信息</CardTitle>
            <CardDescription>AI 从截图中识别出的候选人信息</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border p-3">
                <div className="text-xs text-muted-foreground">姓名</div>
                <div className="text-sm font-medium mt-0.5">{extractedData.name || "—"}</div>
              </div>
              <div className="rounded-lg border p-3">
                <div className="text-xs text-muted-foreground">目标岗位</div>
                <div className="text-sm font-medium mt-0.5">{extractedData.position || "—"}</div>
              </div>
            </div>
            {step === 2 && !scoreMutation.isPending && !scoreResult && (
              <Button className="w-full" onClick={() => scoreMutation.mutate()}>
                <Sparkles className="mr-2 h-4 w-4" />
                开始 AI 打分
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {step >= 2 && scoreResult && (
        <ScoreCard
          score={scoreResult.score}
          matchedItems={scoreResult.matched}
          missingItems={scoreResult.missing}
          aiReason={scoreResult.reason}
        />
      )}

      {step === 3 && !scriptResult && !scriptMutation.isPending && (
        <Button className="w-full" onClick={() => scriptMutation.mutate()}>
          <MessageSquareText className="mr-2 h-4 w-4" />
          生成跟进话术
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      )}

      {step === 3 && scriptResult && (
        <ScriptGenerator scripts={scriptResult} />
      )}

      {step === 3 && scriptResult && (
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={reset}>
            <RotateCcw className="mr-2 h-4 w-4" />
            处理下一个
          </Button>
        </div>
      )}
    </div>
  );
}
