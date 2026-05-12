"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { HAIRSTYLES } from "@/lib/mock-data";

interface HairstyleSelectorProps {
  selected: string[];
  onChange: (selected: string[]) => void;
}

export function HairstyleSelector({ selected, onChange }: HairstyleSelectorProps) {
  const toggle = (id: string) => {
    if (selected.includes(id)) {
      onChange(selected.filter((s) => s !== id));
    } else {
      onChange([...selected, id]);
    }
  };

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {HAIRSTYLES.map((hs) => {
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
