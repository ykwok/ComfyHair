// DEPRECATED: 以下数据为前端 mock fallback，仅在本地演示或后端不可用时使用。
// 正式环境所有数据应通过 lib/api.ts 获取。

export interface Hairstyle {
  id: string;
  name: string;
  thumbnail: string;
  description: string;
}

export interface ModelReview {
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
  reviews: ModelReview[];
}

export const HAIRSTYLES: Hairstyle[] = [
  {
    id: "short-bob",
    name: "清爽短发",
    thumbnail: "https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?w=200&h=200&fit=crop",
    description: "利落干练，显脸小",
  },
  {
    id: "long-wavy",
    name: "大波浪长卷发",
    thumbnail: "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=200&h=200&fit=crop",
    description: "浪漫优雅，女人味十足",
  },
  {
    id: "pixie-cut",
    name: "精灵短发",
    thumbnail: "https://images.unsplash.com/photo-1580618672591-eb180b1a973f?w=200&h=200&fit=crop",
    description: "时尚前卫，个性十足",
  },
  {
    id: "straight-long",
    name: "黑长直",
    thumbnail: "https://images.unsplash.com/photo-1522337660859-02fbefca4702?w=200&h=200&fit=crop",
    description: "清纯自然，经典不过时",
  },
  {
    id: "curly-afro",
    name: "蓬松卷发",
    thumbnail: "https://images.unsplash.com/photo-1620122303020-87ec80861f6b?w=200&h=200&fit=crop",
    description: "活力四射，发量翻倍",
  },
  {
    id: "side-bangs",
    name: "空气刘海长直发",
    thumbnail: "https://images.unsplash.com/photo-1500917293891-ef795e70e1f6?w=200&h=200&fit=crop",
    description: "甜美减龄，韩系风格",
  },
];

export const MOCK_RESULTS: ResultItem[] = [
  {
    id: "res-1",
    hairstyleId: "short-bob",
    hairstyleName: "清爽短发",
    originalImage: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&h=400&fit=crop",
    resultImage: "https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?w=400&h=400&fit=crop",
    reviews: [
      {
        modelName: "GPT-4o",
        style: "理性客观",
        comment:
          "这款短发很好地修饰了脸型轮廓，露出颈部线条增添了干练感。建议搭配淡妆以平衡短发的硬朗感。",
      },
      {
        modelName: "Claude 3.5",
        style: "文艺细腻",
        comment:
          "如一缕清风拂过城市森林。短发让你的五官更加立体分明，像是从侯麦电影中走出来的女主角，带着一种不经意的法式优雅。",
      },
      {
        modelName: "Kimi",
        style: "亲切务实",
        comment:
          "这个发型很显年轻！短发打理起来也省事，早上起来吹两下就好了。不过冬天脖子会有点冷，记得备条围巾~",
      },
    ],
  },
  {
    id: "res-2",
    hairstyleId: "long-wavy",
    hairstyleName: "大波浪长卷发",
    originalImage: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&h=400&fit=crop",
    resultImage: "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=400&h=400&fit=crop",
    reviews: [
      {
        modelName: "GPT-4o",
        style: "理性客观",
        comment:
          "大波浪卷发的弧度与面部比例协调，有效柔化了下颌线条。建议定期护理以保持卷度的弹性和光泽。",
      },
      {
        modelName: "Claude 3.5",
        style: "文艺细腻",
        comment:
          "每一缕卷发都像是在诉说着一个温柔的故事。海浪般的起伏间，你仿佛随时会出现在一首 Lana Del Rey 的歌里，慵懒又迷人。",
      },
      {
        modelName: "Kimi",
        style: "亲切务实",
        comment:
          "大波浪确实是约会神器！但实话实说，这个发型每天早上要花20分钟打理，而且下雨天卷度容易塌，得常备卷发棒。",
      },
    ],
  },
  {
    id: "res-3",
    hairstyleId: "pixie-cut",
    hairstyleName: "精灵短发",
    originalImage: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&h=400&fit=crop",
    resultImage: "https://images.unsplash.com/photo-1580618672591-eb180b1a973f?w=400&h=400&fit=crop",
    reviews: [
      {
        modelName: "GPT-4o",
        style: "理性客观",
        comment:
          "精灵短发对五官立体度要求较高。当前效果显示眉眼优势被放大，但建议搭配耳饰以平衡头部轮廓。",
      },
      {
        modelName: "Claude 3.5",
        style: "文艺细腻",
        comment:
          "这是勇敢的宣言，是剪掉束缚的仪式。你看起来像是会在凌晨三点写诗、在旧书店里发现宝藏的那种人。短发让你的灵魂露了出来。",
      },
      {
        modelName: "Kimi",
        style: "亲切务实",
        comment:
          "哇，这个造型太酷了！不过提醒你，剪这么短之后至少要一个月去修一次，不然很容易变成'蘑菇头'。",
      },
    ],
  },
  {
    id: "res-4",
    hairstyleId: "straight-long",
    hairstyleName: "黑长直",
    originalImage: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&h=400&fit=crop",
    resultImage: "https://images.unsplash.com/photo-1522337660859-02fbefca4702?w=400&h=400&fit=crop",
    reviews: [
      {
        modelName: "GPT-4o",
        style: "理性客观",
        comment:
          "黑长直发型经典且百搭，纵向线条有视觉拉长效果。建议保持发尾整齐，并注意头皮健康以维持发质光泽。",
      },
      {
        modelName: "Claude 3.5",
        style: "文艺细腻",
        comment:
          "东方美学的极致表达。如墨染的丝绸，如深夜的河流。黑长直让你看起来像是从古画里走出的人，带着千年的含蓄与沉静。",
      },
      {
        modelName: "Kimi",
        style: "亲切务实",
        comment:
          "黑长直永远不会出错！上学上班都合适，而且不用染不用烫，省钱又省事。就是夏天会有点热，扎起来就好了。",
      },
    ],
  },
];

export function generateShareId(): string {
  return Math.random().toString(36).substring(2, 10);
}
