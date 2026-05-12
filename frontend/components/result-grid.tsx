"use client";

import { useState } from "react";
import { ZoomIn, Share2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { MOCK_RESULTS, type ResultItem } from "@/lib/mock-data";

interface ResultGridProps {
  results?: ResultItem[];
}

export function ResultGrid({ results = MOCK_RESULTS }: ResultGridProps) {
  const [zoomItem, setZoomItem] = useState<ResultItem | null>(null);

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
            </div>
          </div>
        ))}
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
                />
              </div>
              <div className="space-y-2">
                <span className="text-sm font-medium">效果图</span>
                <img
                  src={zoomItem.resultImage}
                  alt={zoomItem.hairstyleName}
                  className="aspect-square w-full rounded-xl object-cover"
                />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
