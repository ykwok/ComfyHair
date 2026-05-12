import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { getShare, API_BASE_URL } from "@/lib/api";

export const runtime = "edge";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const shareId = searchParams.get("shareId");

  let title = "AI 发型试戴分享";
  let subtitle = "来看看我的 AI 发型试戴效果";
  let imageUrl: string | null = null;

  if (shareId) {
    try {
      const share = await getShare(shareId);
      title = "AI 发型试戴分享";
      subtitle = `用 ComfyHair 试戴了 ${share.results.length} 款发型`;
      imageUrl = share.results[0]?.result_image_url ?? null;
    } catch {
      // Fallback to defaults
    }
  }

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#0f0f0f",
          backgroundImage:
            "radial-gradient(circle at 50% 0%, #1a1a2e 0%, #0f0f0f 60%)",
          color: "white",
          padding: 40,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            marginBottom: 24,
          }}
        >
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              background: "linear-gradient(135deg, #6366f1, #a855f7)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginRight: 16,
              fontSize: 28,
              fontWeight: 700,
            }}
          >
            ✦
          </div>
          <div style={{ fontSize: 32, fontWeight: 700, letterSpacing: -0.5 }}>
            ComfyHair
          </div>
        </div>

        {imageUrl ? (
          <div
            style={{
              display: "flex",
              width: 280,
              height: 280,
              borderRadius: 20,
              overflow: "hidden",
              marginBottom: 32,
              border: "3px solid rgba(255,255,255,0.1)",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt=" hairstyle"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
              }}
            />
          </div>
        ) : (
          <div
            style={{
              display: "flex",
              width: 280,
              height: 280,
              borderRadius: 20,
              background: "rgba(255,255,255,0.05)",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 32,
              fontSize: 64,
            }}
          >
            ✦
          </div>
        )}

        <div
          style={{
            fontSize: 48,
            fontWeight: 800,
            marginBottom: 12,
            textAlign: "center",
            letterSpacing: -1,
          }}
        >
          {title}
        </div>
        <div
          style={{
            fontSize: 24,
            color: "rgba(255,255,255,0.7)",
            textAlign: "center",
          }}
        >
          {subtitle}
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
