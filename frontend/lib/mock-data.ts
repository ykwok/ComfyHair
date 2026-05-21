export interface Review {
  modelName: string;
  style: string;
  comment: string;
}

export interface ResultItem {
  id: string;
  hairstyleId: string;
  hairstyleName: string;
  originalImage: string;
  resultImage: string;
  reviews: Review[];
}

export interface Hairstyle {
  id: string;
  name: string;
  thumbnail: string;
  description: string;
}

export const HAIRSTYLES: Hairstyle[] = [
  { id: "bob", name: "波波头", thumbnail: "/hairstyles/bob.jpg", description: "干练利落的经典短发" },
  { id: "long-wavy", name: "长波浪", thumbnail: "/hairstyles/long-wavy.jpg", description: "浪漫优雅的大波浪" },
  { id: "pixie", name: "精灵短发", thumbnail: "/hairstyles/pixie.jpg", description: "俏皮灵动的超短发" },
  { id: "straight", name: "黑长直", thumbnail: "/hairstyles/straight.jpg", description: "清纯气质的长直发" },
  { id: "curly", name: "羊毛卷", thumbnail: "/hairstyles/curly.jpg", description: "蓬松可爱的卷发" },
  { id: "bun", name: "丸子头", thumbnail: "/hairstyles/bun.jpg", description: "清爽利落的盘发" },
];

export const MOCK_RESULTS: ResultItem[] = [
  {
    id: "1",
    hairstyleId: "bob",
    hairstyleName: "波波头",
    originalImage: "/results/original.jpg",
    resultImage: "/results/bob.jpg",
    reviews: [
      { modelName: "GPT-4o", style: "专业", comment: "波波头非常修饰脸型，显得干练又有气质。" },
      { modelName: "Gemini", style: "轻松", comment: "这个发型让你看起来年轻了五岁！" },
    ],
  },
  {
    id: "2",
    hairstyleId: "long-wavy",
    hairstyleName: "长波浪",
    originalImage: "/results/original.jpg",
    resultImage: "/results/long-wavy.jpg",
    reviews: [
      { modelName: "GPT-4o", style: "专业", comment: "长波浪增加了柔美感，适合多种场合。" },
      { modelName: "Gemini", style: "轻松", comment: "浪漫又优雅，非常适合你。" },
    ],
  },
];
