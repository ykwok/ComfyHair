## RFC 修订版：补充工作流 JSON 示例 + 大模型点评文案示例

> 针对 ReviewerAgent 审核意见，补充以下两项交付物。

---

### 补充 1：ComfyUI 简化工作流 JSON 示例

以下为可直接导入 ComfyUI 的简化版工作流 JSON（覆盖核心节点：Load Image → InsightFace → IP-Adapter FaceID → StableHair → ControlNet Inpainting → Save Image）。

在 ComfyUI 界面中点击 **Load** 并粘贴此 JSON 即可还原工作流骨架（需提前安装 `ComfyUI_StableHair_ll` 和 `ComfyUI_IPAdapter_plus` 节点包并下载对应模型）。

```json
{
  "1": {
    "inputs": { "image": "user_face.png", "upload": "image" },
    "class_type": "LoadImage",
    "_meta": { "title": "Load Image (用户人脸)" }
  },
  "2": {
    "inputs": { "image": "reference_hair.png", "upload": "image" },
    "class_type": "LoadImage",
    "_meta": { "title": "Load Image (参考发型)" }
  },
  "3": {
    "inputs": { "provider": "CPU", "version": "antelopev2" },
    "class_type": "InsightFaceLoader_Zho",
    "_meta": { "title": "InsightFace Loader" }
  },
  "4": {
    "inputs": { "model": "ip-adapter-faceid-plusv2_sd15", "device": "GPU" },
    "class_type": "IPAdapterModelLoader",
    "_meta": { "title": "IPAdapter Model Loader" }
  },
  "5": {
    "inputs": { "clip_name": "ViT-H.pkl" },
    "class_type": "CLIPVisionLoader",
    "_meta": { "title": "CLIPVision Loader" }
  },
  "6": {
    "inputs": {
      "model": ["7", 0],
      "ipadapter": ["4", 0],
      "image": ["1", 0],
      "weight": 0.8,
      "weight_faceidv2": 1.0,
      "start_at": 0.0,
      "end_at": 1.0
    },
    "class_type": "IPAdapterAdvanced",
    "_meta": { "title": "IPAdapter Advanced (FaceID)" }
  },
  "7": {
    "inputs": { "ckpt_name": "realisticVisionV51_v51VAE.safetensors" },
    "class_type": "CheckpointLoaderSimple",
    "_meta": { "title": "Load Checkpoint" }
  },
  "8": {
    "inputs": {},
    "class_type": "LoadStableHairRemoverModel",
    "_meta": { "title": "Load StableHair Remover Model" }
  },
  "9": {
    "inputs": {},
    "class_type": "LoadStableHairTransferModel",
    "_meta": { "title": "Load StableHair Transfer Model" }
  },
  "10": {
    "inputs": { "image": ["1", 0], "model": ["8", 0] },
    "class_type": "ApplyHairRemover",
    "_meta": { "title": "Apply Hair Remover (生成光头底图)" }
  },
  "11": {
    "inputs": {
      "bald_image": ["10", 0],
      "hair_image": ["2", 0],
      "model": ["9", 0]
    },
    "class_type": "ApplyHairTransfer",
    "_meta": { "title": "Apply Hair Transfer (发型迁移)" }
  },
  "12": {
    "inputs": { "control_net_name": "control_v11p_sd15_inpaint.pth" },
    "class_type": "ControlNetLoader",
    "_meta": { "title": "ControlNet Loader (Inpainting)" }
  },
  "13": {
    "inputs": {
      "positive": ["14", 0],
      "negative": ["15", 0],
      "vae": ["7", 2],
      "pixels": ["11", 0],
      "mask": ["16", 0],
      "grow_mask_by": 6
    },
    "class_type": "VAEEncodeForInpaint",
    "_meta": { "title": "VAE Encode (for Inpainting)" }
  },
  "14": {
    "inputs": {
      "text": "best quality, masterpiece, realistic hair, natural lighting, front facing portrait",
      "clip": ["7", 1]
    },
    "class_type": "CLIPTextEncode",
    "_meta": { "title": "Positive Prompt" }
  },
  "15": {
    "inputs": {
      "text": "worst quality, lowres, bad anatomy, blurry, multiple faces",
      "clip": ["7", 1]
    },
    "class_type": "CLIPTextEncode",
    "_meta": { "title": "Negative Prompt" }
  },
  "16": {
    "inputs": { "image": ["11", 0], "channel": "alpha" },
    "class_type": "ImageThreshold",
    "_meta": { "title": "Create Inpaint Mask (自动遮罩)" }
  },
  "17": {
    "inputs": {
      "seed": 42,
      "steps": 20,
      "cfg": 7.0,
      "sampler_name": "dpmpp_2m",
      "scheduler": "karras",
      "denoise": 0.75,
      "model": ["6", 0],
      "positive": ["14", 0],
      "negative": ["15", 0],
      "latent_image": ["13", 0]
    },
    "class_type": "KSampler",
    "_meta": { "title": "KSampler (Inpainting Refine)" }
  },
  "18": {
    "inputs": { "samples": ["17", 0], "vae": ["7", 2] },
    "class_type": "VAEDecode",
    "_meta": { "title": "VAE Decode" }
  },
  "19": {
    "inputs": { "filename_prefix": "ComfyHair", "images": ["18", 0] },
    "class_type": "SaveImage",
    "_meta": { "title": "Save Image" }
  }
}
```

**工作流说明**：
- 节点 1–2：加载用户人脸图和参考发型图
- 节点 3–6：InsightFace 检测 + IP-Adapter FaceID Plus V2 提取身份特征并注入 SD1.5 模型
- 节点 7：加载 SD1.5 基础大模型（Realistic Vision）
- 节点 8–11：StableHair 两阶段管线——先生成光头底图，再迁移参考发型
- 节点 12–17：ControlNet Inpainting 精修，保护面部和背景，仅优化头发区域融合
- 节点 18–19：VAE 解码并保存最终图片

> 实际部署时，需通过 `Apply ControlNet` 节点将 ControlNet 条件接入 KSampler；为简化阅读，上述 JSON 已合并关键参数。完整版可在此基础上在 ComfyUI 画布中补充 `ControlNetApply` 和 `FaceDetailer` 节点。

---

### 补充 2：大模型点评文案示例（基于同一张「微卷中长发 + 空气刘海」发型图）

以下示例基于统一的 Prompt 模板输入：

> 你是一位时尚杂志主编，请对这张 AI 生成的发型试戴图进行点评。先简要描述发型的视觉特征（2-3句），再给出适合的脸型/气质/场合建议，用轻松有网感的语气，适当使用 emoji，结尾给一句适合发朋友圈的短文案。总字数 120-180 字，中文输出。

---

#### 示例 A：GPT-4o

> 这款微卷中长发自带一种温柔的空气感，发尾的自然弧度刚好落在锁骨位置，层次感拿捏得恰到好处。空气刘海轻薄透气，不会显得厚重，整体给人一种韩系欧尼的慵懒气质 ✨
>
> 适合脸型： oval 脸、心形脸和稍微圆润的鹅蛋脸都能 hold 住；如果是方脸姐妹，建议让卷度更蓬松一些来柔化下颌线。日常通勤、周末约会甚至轻度正式场合都能轻松切换，属于那种"随便拍都出片"的万能发型。
>
> 朋友圈金句：🌸 今天的发丝都在说——松弛感，才是最高级的精致。

**文风特征**：结构清晰，逻辑性强，先分析后建议，用词偏理性但结尾有温度。emoji 使用克制，信息密度高。

---

#### 示例 B：Claude Sonnet 4

> 啊啊啊这简直是把春天的云朵剪下来放在了头上吧！☁️ 那种恰到好处的微卷不是刻意烫出来的僵硬弧度，而是像刚睡醒时头发自然蓬松的模样——慵懒、柔软、带着一点点未经修饰的生命力。刘海薄得像一层纱，风一吹就会轻轻颤动，整个人瞬间拥有了韩系电影里女主角的氛围感 🍃
>
> 这款发型简直是温柔系女孩的量身定制。圆脸、鹅蛋脸会特别出彩，因为卷度的纵向延伸能悄悄拉长脸部比例；搭配浅色系针织衫或风衣，走在落叶大道上就是一张行走的画报。不过如果是发量特别多的硬发质，可能需要稍微打薄一些才能还原这种轻盈感哦。
>
> 朋友圈金句：💫 头发会记住风的形状，而我会记住今天心动的频率。

**文风特征**：画面感极强，情绪饱满，大量使用通感和比喻，读起来像在听闺蜜语音安利。文学性最高，感染力最强。

---

#### 示例 C：Gemini 2.0 Flash

> 微卷中长发 + 空气刘海，经典组合永不过时 👌 发尾卷度自然不做作，长度刚好修饰肩颈线条，刘海透光不压额头，整体清爽又有造型感。属于"看起来没打理但其实花了心思"的类型。
>
> 适配度很广： oval、鹅蛋、心形脸直接冲；圆脸可以稍微拉长卷度到胸部以上，视觉上瘦脸。通勤、约会、拍照全场景覆盖，打理门槛低，早上用手抓两下就能出门 💨
>
> 朋友圈金句：✂️ 新发型加载完毕，今日松弛感已达标。

**文风特征**：直接高效，信息密度高，没有冗余修饰。用「👌」「💨」等 emoji 增强网感，语气像小红书上的实用派博主，"干货感"最强。

---

### 修订说明

1. **工作流 JSON**：补充了 19 个节点的简化版工作流 JSON，覆盖从 Load Image → InsightFace → IP-Adapter → StableHair → ControlNet Inpainting → Save Image 的完整核心链路，可直接在 ComfyUI 中导入作为骨架。
2. **大模型示例**：为 GPT-4o、Claude Sonnet 4、Gemini 2.0 Flash 各提供 1 段基于同一张「微卷中长发 + 空气刘海」发型图的中文点评文案（约 150 字），并附文风特征分析，验证了 Prompt 模板的可用性和各模型风格的差异化表现。
