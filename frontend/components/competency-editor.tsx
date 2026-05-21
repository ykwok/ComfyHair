"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";
import type { CompetencyItem } from "@/types";

interface CompetencyEditorProps {
  items: CompetencyItem[];
  onChange: (items: CompetencyItem[]) => void;
}

export function CompetencyEditor({ items, onChange }: CompetencyEditorProps) {
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<"required" | "bonus">("required");
  const [newWeight, setNewWeight] = useState(20);

  const addItem = () => {
    if (!newName.trim()) return;
    const item: CompetencyItem = {
      id: `c-${Date.now()}`,
      name: newName.trim(),
      type: newType,
      weight: newWeight,
    };
    onChange([...items, item]);
    setNewName("");
    setNewWeight(20);
  };

  const removeItem = (id: string) => {
    onChange(items.filter((i) => i.id !== id));
  };

  const updateWeight = (id: string, weight: number) => {
    onChange(items.map((i) => (i.id === id ? { ...i, weight } : i)));
  };

  const totalWeight = items.reduce((sum, i) => sum + i.weight, 0);

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {items.map((item) => (
          <Card key={item.id} className="shadow-sm">
            <CardContent className="py-3 px-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{item.name}</span>
                  <Badge variant={item.type === "required" ? "default" : "secondary"} className="text-[10px]">
                    {item.type === "required" ? "硬性要求" : "加分项"}
                  </Badge>
                </div>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => removeItem(item.id)}>
                  <Trash2 className="h-4 w-4 text-muted-foreground" />
                </Button>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>权重</span>
                  <span>{item.weight}%</span>
                </div>
                <Slider
                  value={[item.weight]}
                  min={1}
                  max={100}
                  step={1}
                  onValueChange={(v) => updateWeight(item.id, Array.isArray(v) ? v[0] : v)}
                />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span>总权重: {totalWeight}%</span>
        {totalWeight !== 100 && (
          <span className="text-amber-500">{totalWeight > 100 ? "超出 100%" : "不足 100%"}</span>
        )}
      </div>

      <Card className="shadow-sm border-dashed">
        <CardContent className="py-4 px-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">能力项名称</Label>
              <Input
                placeholder="例如：React 精通"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="h-8"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">类型</Label>
              <Select
                value={newType}
                onChange={(e) => setNewType(e.target.value as "required" | "bonus")}
                className="h-8"
              >
                <option value="required">硬性要求</option>
                <option value="bonus">加分项</option>
              </Select>
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <Label className="text-xs">权重</Label>
              <span>{newWeight}%</span>
            </div>
            <Slider value={[newWeight]} min={1} max={100} step={1} onValueChange={(v) => setNewWeight(Array.isArray(v) ? v[0] : v)} />
          </div>
          <Button size="sm" className="w-full" onClick={addItem} disabled={!newName.trim()}>
            <Plus className="mr-2 h-4 w-4" />
            添加能力项
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
