"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { UploadZone } from "@/components/upload-zone";
import { HairstyleSelector } from "@/components/hairstyle-selector";
import { toast } from "sonner";

export default function UploadPage() {
  const router = useRouter();
  const [image, setImage] = useState<string | null>(null);
  const [selectedHairstyles, setSelectedHairstyles] = useState<string[]>([]);
  const [generating, setGenerating] = useState(false);

  const handleGenerate = async () => {
    if (!image) {
      toast.error("请先上传照片");
      return;
    }
    if (selectedHairstyles.length === 0) {
      toast.error("请至少选择一款发型");
      return;
    }

    setGenerating(true);
    toast.loading("AI 正在为你生成发型效果...", { duration: 2000 });

    // Mock generation delay
    await new Promise((resolve) => setTimeout(resolve, 2500));

    setGenerating(false);
    toast.success("生成完成！");
    router.push("/result");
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
        <Card>
          <CardHeader>
            <CardTitle className="text-base">1. 上传照片</CardTitle>
            <CardDescription>支持拖拽、点击、粘贴三种上传方式</CardDescription>
          </CardHeader>
          <CardContent>
            <UploadZone image={image} onImageChange={setImage} />
          </CardContent>
        </Card>

        <Card>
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
              生成中...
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
