import type { Metadata } from "next";

interface ShareLayoutProps {
  params: Promise<{ id: string }>;
  children: React.ReactNode;
}

export async function generateMetadata({ params }: ShareLayoutProps): Promise<Metadata> {
  const { id } = await params;
  const title = `ComfyHair - AI 发型试戴分享`;
  const description = `来看看我的 AI 发型试戴效果！用 ComfyHair 试戴了多款发型，还能看不同大模型的专业点评。`;
  const image = `https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?w=1200&h=630&fit=crop`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      url: `/share/${id}`,
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: "AI 发型试戴效果",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export default function ShareLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
