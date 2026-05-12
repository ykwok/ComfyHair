"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Share2, Copy, MessageCircle, ExternalLink, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ResultGrid } from "@/components/result-grid";
import { getShare, type ShareData } from "@/lib/api";
import { handleApiError } from "@/lib/toast-error";
import { toast } from "sonner";

export default function SharePage() {
  const params = useParams();
  const id = params.id as string;

  const [share, setShare] = useState<ShareData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    getShare(id)
      .then((data) => setShare(data))
      .catch((err) => handleApiError(err, "获取分享内容失败"))
      .finally(() => setLoading(false));
  }, [id]);

  const handleCopyLink = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
      toast.success("链接已复制到剪贴板");
    });
  };

  const handleShareWeibo = () => {
    const url = encodeURIComponent(window.location.href);
    const text = encodeURIComponent("来看看我的 AI 发型试戴效果！");
    window.open(`https://service.weibo.com/share/share.php?url=${url}&title=${text}`, "_blank");
  };

  const handleShareTwitter = () => {
    const url = encodeURIComponent(window.location.href);
    const text = encodeURIComponent("Check out my AI hairstyle try-on results!");
    window.open(`https://twitter.com/intent/tweet?url=${url}&text=${text}`, "_blank");
  };

  const handleShareWechat = () => {
    toast.info("请截图或复制链接分享给微信好友");
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex h-64 items-center justify-center text-muted-foreground">
          <Loader2 className="mr-2 h-6 w-6 animate-spin" />
          加载分享内容...
        </div>
      </div>
    );
  }

  if (!share) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-muted-foreground/30 text-muted-foreground">
          <p className="mb-2 text-lg font-medium">分享内容不存在</p>
          <p className="text-sm">该分享链接可能已过期或无效</p>
        </div>
      </div>
    );
  }

  const previewResults = share.results.slice(0, 4);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <Card className="mb-8 overflow-hidden">
        <CardContent className="p-0">
          <div className="relative">
            <div className="grid grid-cols-2 sm:grid-cols-4">
              {previewResults.map((item) => (
                <div key={item.hairstyle_id} className="relative aspect-square">
                  <img
                    src={item.result_image_url}
                    alt={item.hairstyle_name}
                    className="h-full w-full object-cover"
                    loading="lazy"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "/file.svg";
                    }}
                  />
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-2">
                    <p className="text-xs font-medium text-white">{item.hairstyle_name}</p>
                  </div>
                </div>
              ))}
              {previewResults.length === 0 && (
                <div className="relative aspect-square bg-muted" />
              )}
            </div>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="rounded-xl bg-black/50 px-6 py-3 text-center backdrop-blur-sm">
                <h1 className="text-lg font-bold text-white">AI 发型试戴分享</h1>
                <p className="text-xs text-white/80">@{share.share_id}</p>
              </div>
            </div>
          </div>
          <div className="p-4 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold">来看看我的 AI 发型试戴效果</h2>
                <p className="text-sm text-muted-foreground">
                  用 ComfyHair 试戴了 {share.results.length} 款发型，来看看哪款最适合我
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleCopyLink}>
                  <Copy className="mr-1.5 h-3.5 w-3.5" />
                  复制链接
                </Button>
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <Button variant="outline" size="sm" className="flex-1" onClick={handleShareWechat}>
                <MessageCircle className="mr-1.5 h-3.5 w-3.5" />
                微信
              </Button>
              <Button variant="outline" size="sm" className="flex-1" onClick={handleShareWeibo}>
                <Share2 className="mr-1.5 h-3.5 w-3.5" />
                微博
              </Button>
              <Button variant="outline" size="sm" className="flex-1" onClick={handleShareTwitter}>
                <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                Twitter
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="mb-4 flex items-center gap-2">
        <Badge variant="secondary">分享详情</Badge>
      </div>
      <ResultGrid
        task={{
          task_id: share.task_id,
          status: "completed",
          results: share.results,
        }}
      />
    </div>
  );
}
