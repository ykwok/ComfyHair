"use client";

import { useRouter } from "next/navigation";
import { Share2, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResultGrid } from "@/components/result-grid";
import { toast } from "sonner";

export default function ResultPage() {
  const router = useRouter();

  const handleShare = () => {
    const shareUrl = `${window.location.origin}/share/demo123`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      toast.success("分享链接已复制", { description: shareUrl });
    });
  };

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
          <Button variant="outline" onClick={handleShare}>
            <Share2 className="mr-2 h-4 w-4" />
            分享
          </Button>
        </div>
      </div>

      <ResultGrid />

      <div className="mt-10 flex justify-center">
        <Button size="lg" onClick={() => router.push("/")}>
          <Sparkles className="mr-2 h-4 w-4" />
          重新生成
        </Button>
      </div>
    </div>
  );
}
