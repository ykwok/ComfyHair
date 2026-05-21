import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { ScoreCard } from "@/components/score-card";

describe("ScoreCard", () => {
  const defaultProps = {
    score: 82,
    matchedItems: ["React 精通", "TypeScript"],
    missingItems: ["性能优化"],
    aiReason: "候选人基础扎实，经验丰富。",
  };

  it("renders score and AI reason", () => {
    render(<ScoreCard {...defaultProps} />);
    expect(screen.getByText("82")).toBeInTheDocument();
    expect(screen.getByText("AI 打分结果")).toBeInTheDocument();
    expect(screen.getByText(defaultProps.aiReason)).toBeInTheDocument();
  });

  it("shows correct match label for high score", () => {
    render(<ScoreCard {...defaultProps} score={88} />);
    expect(screen.getByText("高度匹配")).toBeInTheDocument();
  });

  it("shows correct match label for medium score", () => {
    render(<ScoreCard {...defaultProps} score={70} />);
    expect(screen.getByText("基本匹配")).toBeInTheDocument();
  });

  it("shows correct match label for low score", () => {
    render(<ScoreCard {...defaultProps} score={45} />);
    expect(screen.getByText("匹配度较低")).toBeInTheDocument();
  });

  it("toggles matched items list", () => {
    render(<ScoreCard {...defaultProps} />);
    expect(screen.getByText("React 精通")).toBeInTheDocument();
    const toggle = screen.getByText(/命中项/);
    fireEvent.click(toggle);
    expect(screen.queryByText("React 精通")).not.toBeInTheDocument();
    fireEvent.click(toggle);
    expect(screen.getByText("React 精通")).toBeInTheDocument();
  });

  it("toggles missing items list", () => {
    render(<ScoreCard {...defaultProps} />);
    expect(screen.getByText("性能优化")).toBeInTheDocument();
    const toggle = screen.getByText(/缺失项/);
    fireEvent.click(toggle);
    expect(screen.queryByText("性能优化")).not.toBeInTheDocument();
    fireEvent.click(toggle);
    expect(screen.getByText("性能优化")).toBeInTheDocument();
  });
});
