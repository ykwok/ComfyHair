"use client";

import { useState } from "react";
import { ZoomIn, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { type GenerationTask, type GenerationResult } from "@/lib/api";

interface ResultGridProps {
  task?: GenerationTask | null;
}

interface DisplayItem {
  id: string;
  hairstyleId: string;
  hairstyleName: string;
  originalImage: string;
  resultImage: string;
  reviews: { modelName: string; style: string; comment: string }[];
}

function mapResult(r: GenerationResult, index: number): DisplayItem {
  return {
    id: `${r.hairstyle_id}-${index}`,
    hairstyleId: r.hairstyle_id,
    hairstyleName: r.hairstyle_name,
    originalImage: r.original_image_url,
    resultImage: r.result_image_url,
    reviews: r.reviews.map((rv) => ({
      modelName: rv.model_name,
      style: rv.style,
      comment: rv.comment,
    })),
  };
}

export function ResultGrid({ task }: ResultGridProps) {
  const [zoomItem, setZoomItem] = useState<DisplayItem | null>(null);

  const results: DisplayItem[] = task?.results?.map(mapResult) ?? [];
  const isRunning = task?.status === "running" || task?.status === "pending";
  const totalExpected = task?.results ? task.results.length : 0;

  // If running and no results yet, show skeleton placeholders for a better UX
  const showSkeletons = isRunning && results.length === 0;

  return (
    <>
      <div className="grid gap-6 sm:grid-cols-2">
        {results.map((item) => (
          <div
            key={item.id}
            className="group overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-shadow hover:shadow-md"
          >
            <div className="relative">
              <div className="grid grid-cols-2">
                <div className="relative aspect-square">
                  <img
                    src={item.originalImage}
                    alt="原图"
                    className="h-full w-full object-cover"
                    loading="lazy"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "/file.svg";
                    }}
                  />
                  <span className="absolute left-2 top-2 rounded-md bg-black/60 px-2 py-0.5 text-xs text-white">
                    原图
                  </span>
                </div>
                <div className="relative aspect-square">
                  <img
                    src={item.resultImage}
                    alt={item.hairstyleName}
                    className="h-full w-full object-cover"
                    loading="lazy"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "/file.svg";
                    }}
                  />
                  <span className="absolute right-2 top-2 rounded-md bg-primary/90 px-2 py-0.5 text-xs text-primary-foreground">
                    {item.hairstyleName}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setZoomItem(item)}
                className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100"
                aria-label="放大查看"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4">
              <div className="mb-3 flex items-center gap-2">
                <Badge variant="secondary">{item.hairstyleName}</Badge>
                <span className="text-xs text-muted-foreground">
                  {item.reviews.length} 个模型点评
                </span>
              </div>

              {item.reviews.length > 0 ? (
                <Tabs defaultValue={item.reviews[0]?.modelName} className="w-full">
                  <TabsList className="mb-2 h-8 w-full">
                    {item.reviews.map((review) => (
                      <TabsTrigger
                        key={review.modelName}
                        value={review.modelName}
                        className="text-xs"
                      >
                        {review.modelName}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                  {item.reviews.map((review) => (
                    <TabsContent
                      key={review.modelName}
                      value={review.modelName}
                      className="mt-0"
                    >
                      <div className="rounded-lg bg-muted/50 p-3">
                        <div className="mb-1 flex items-center gap-2">
                          <span className="text-xs font-medium">{review.modelName}</span>
                          <span className="text-xs text-muted-foreground">
                            {review.style}
                          </span>
                        </div>
                        <p className="text-sm leading-relaxed text-foreground/90">
                          {review.comment}
                        </p>
                      </div>
                    </TabsContent>
                  ))}
                </Tabs>
              ) : (
                <div className="rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
                  点评生成中...
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Loading placeholders for running tasks with partial results */}
        {isRunning && results.length > 0 && (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-muted-foreground/20 p-8 text-muted-foreground">
            <Loader2 className="mb-2 h-6 w-6 animate-spin" />
            <p className="text-sm">还有发型正在生成中...</p>
            {task?.progress !== undefined && (
              <p className="text-xs">{task.progress}%</p>
            )}
          </div>
        )}

        {/* Initial skeleton state */}
        {showSkeletons && (
          <>
            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
              <div className="grid grid-cols-2">
                <Skeleton className="aspect-square" />
                <Skeleton className="aspect-square" />
              </div>
              <div className="space-y-2 p-4">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-16 w-full" />
              </div>
            </div>
            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
              <div className="grid grid-cols-2">
                <Skeleton className="aspect-square" />
                <Skeleton className="aspect-square" />
              </div>
              <div className="space-y-2 p-4">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-16 w-full" />
              </div>
            </div>
          </>
        )}
      </div>

      <Dialog open={!!zoomItem} onOpenChange={() => setZoomItem(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{zoomItem?.hairstyleName} - 效果对比</DialogTitle>
          </DialogHeader>
          {zoomItem && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <span className="text-sm font-medium">原图</span>
                <img
                  src={zoomItem.originalImage}
                  alt="原图"
                  className="aspect-square w-full rounded-xl object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "/file.svg";
                  }}
                />
              </div>
              <div className="space-y-2">
                <span className="text-sm font-medium">效果图</span>
                <img
                  src={zoomItem.resultImage}
                  alt={zoomItem.hairstyleName}
                  className="aspect-square w-full rounded-xl object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "/file.svg";
                  }}
                />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
