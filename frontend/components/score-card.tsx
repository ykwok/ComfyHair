"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronUp, CheckCircle2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface ScoreCardProps {
  score: number;
  matchedItems: string[];
  missingItems: string[];
  aiReason: string;
}

function ScoreRing({ score }: { score: number }) {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  let color = "text-red-500";
  if (score >= 80) color = "text-emerald-500";
  else if (score >= 60) color = "text-amber-500";

  return (
    <div className="relative flex items-center justify-center">
      <svg width="88" height="88" viewBox="0 0 88 88" className="-rotate-90">
        <circle cx="44" cy="44" r={radius} stroke="currentColor" strokeWidth="8" fill="none" className="text-muted" />
        <circle
          cx="44"
          cy="44"
          r={radius}
          stroke="currentColor"
          strokeWidth="8"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={cn("transition-all duration-700", color)}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className={cn("text-2xl font-bold", color)}>{score}</span>
        <span className="text-[10px] text-muted-foreground">分</span>
      </div>
    </div>
  );
}

export function ScoreCard({ score, matchedItems, missingItems, aiReason }: ScoreCardProps) {
  const [showMatched, setShowMatched] = useState(true);
  const [showMissing, setShowMissing] = useState(true);

  return (
    <Card className="shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">AI 打分结果</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-4">
          <ScoreRing score={score} />
          <div className="flex-1 space-y-1">
            <div className="text-sm font-medium">
              {score >= 80 ? "高度匹配" : score >= 60 ? "基本匹配" : "匹配度较低"}
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">{aiReason}</p>
          </div>
        </div>

        <div className="space-y-2">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-between h-8 px-2"
            onClick={() => setShowMatched(!showMatched)}
          >
            <span className="flex items-center gap-2 text-sm font-medium text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              命中项 ({matchedItems.length})
            </span>
            {showMatched ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </Button>
          {showMatched && (
            <div className="flex flex-wrap gap-2 px-2">
              {matchedItems.map((item) => (
                <Badge key={item} variant="secondary" className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  {item}
                </Badge>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-between h-8 px-2"
            onClick={() => setShowMissing(!showMissing)}
          >
            <span className="flex items-center gap-2 text-sm font-medium text-red-600 dark:text-red-400">
              <XCircle className="h-4 w-4" />
              缺失项 ({missingItems.length})
            </span>
            {showMissing ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </Button>
          {showMissing && (
            <div className="flex flex-wrap gap-2 px-2">
              {missingItems.map((item) => (
                <Badge key={item} variant="secondary" className="bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300">
                  {item}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
