"use client";

import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { getHairstyles, type Hairstyle } from "@/lib/api";
import { handleApiError } from "@/lib/toast-error";

interface HairstyleSelectorProps {
  selected: string[];
  onChange: (selected: string[]) => void;
}

export function HairstyleSelector({ selected, onChange }: HairstyleSelectorProps) {
  const [hairstyles, setHairstyles] = useState<Hairstyle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getHairstyles()
      .then((data) => setHairstyles(data))
      .catch((err) => {
        handleApiError(err, "获取发型列表失败");
        // Keep empty list so user sees error state
      })
      .finally(() => setLoading(false));
  }, []);

  const toggle = (id: string) => {
    if (selected.includes(id)) {
      onChange(selected.filter((s) => s !== id));
    } else {
      onChange([...selected, id]);
    }
  };

  if (loading) {
    return (
      <div className="flex h-40 items-center justify-center text-muted-foreground">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        加载发型列表...
      </div>
    );
  }

  if (hairstyles.length === 0) {
    return (
      <div className="flex h-40 flex-col items-center justify-center text-muted-foreground">
        <p>暂无发型数据</p>
        <p className="text-xs">请检查网络连接或稍后重试</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {hairstyles.map((hs) => {
        const isSelected = selected.includes(hs.id);
        return (
          <button
            key={hs.id}
            onClick={() => toggle(hs.id)}
            className={cn(
              "group relative overflow-hidden rounded-xl border-2 text-left transition-all",
              isSelected
                ? "border-primary ring-1 ring-primary"
                : "border-border hover:border-muted-foreground/40"
            )}
          >
            <div className="relative aspect-square w-full overflow-hidden bg-muted">
              <img
                src={hs.thumbnail}
                alt={hs.name}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                loading="lazy"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "/file.svg";
                }}
              />
              {isSelected && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Check className="h-4 w-4" />
                  </div>
                </div>
              )}
            </div>
            <div className="p-2.5">
              <p className="text-sm font-medium">{hs.name}</p>
              <p className="text-xs text-muted-foreground">{hs.description}</p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
