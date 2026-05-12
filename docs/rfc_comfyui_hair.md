## 技术调研: ComfyUI 发型换脸工作流 + 大模型文案点评 完整方案 (RFC)

> 调研日期: 2026-05-12 | 适用项目: ComfyHair (https://github.com/ykwok/ComfyHair.git)

---

## 一、ComfyUI 工作流设计：人脸照片 → 多种发型输出

### 1.1 核心方案选型

经过对现有开源方案、社区实践和模型成熟度的调研，推荐采用 **"StableHair + IP-Adapter FaceID + Inpainting ControlNet" 组合方案**：

| 功能模块 | 推荐方案 | 备选方案 | 选型理由 |
|---------|---------|---------|---------|
| 发型迁移 | **ComfyUI_StableHair_ll** | 手动 Inpainting + LoRA | StableHair 是专为真实世界发型迁移设计的两阶段扩散模型，社区有成熟 ComfyUI 节点 |
| 人脸特征保持 | **IP-Adapter FaceID Plus V2** | InstantID + InsightFace | FaceID Plus V2 在保持身份一致性上效果优秀，且与 SD1.5/SDXL 兼容 |
| 人脸检测/关键点 | **InsightFace (AntelopeV2)** | MediaPipe | InsightFace 是 FaceID 的依赖，同时提供高质量人脸检测和关键点 |
| 区域控制 | **ControlNet Inpainting** | BrushNet | Inpainting ControlNet 可精确控制只修改头发区域，保护面部和背景 |
| 基础模型 | **SD1.5 Realistic Vision** | SDXL Base + Refiner | StableHair 节点官方要求 SD1.5；若追求更高分辨率可上采样 |
| 面部精修 | **FaceDetailer** | 手动 GFPGAN + CodeFormer | FaceDetailer 集成检测-遮罩-修复流程，节点化操作方便 |

### 1.2 工作流节点清单

```
[输入组]
  Load Image (用户上传正面人脸照)
  Load Image (参考发型图 × N)
  
[预处理组]
  Crop Face (裁剪头像区域，建议 512×512 / 768×768，8 的倍数)
  InsightFace Loader (antelopev2 模型)
  
[人脸特征提取组]
  IPAdapter Unified Loader (FaceID PLUS V2)
  IPAdapter Model Loader (ip-adapter-faceid-plusv2_sd15)
  CLIPVision Loader (ViT-H)
  IPAdapter Advanced (提取用户 face embedding)
  
[发型迁移组 — 每款发型一次]
  LoadStableHairRemoverModel (hair_bald_model.bin)
  LoadStableHairTransferModel (hair_encoder + adapter + controlnet)
  ApplyHairRemover (生成光头底图)
  ApplyHairTransfer (将参考发型迁移到光头底图)
  
[融合精修组]
  ControlNet Loader (control_v11p_sd15_inpaint)
  VAE Encoder (for Inpainting)
  KSampler (dpmpp_2m_karras, 20-25 steps)
  VAEDecode
  FaceDetailer (修复面部细节)
  Image Resize / Upscale (可选，4x-UltraSharp 上采样)
  
[输出组]
  Save Image / Preview Image
```

### 1.3 输入输出规范

| 参数 | 要求 |
|-----|------|
| 输入图片 | 正面人脸照，JPG/PNG，建议 ≥768×768，光线均匀 |
| 参考发型图 | 正面照，与用户图尺寸一致（8 的倍数），清晰展示发型 |
| 输出尺寸 | 512×512 (SD1.5 默认) → 上采样至 2048×2048 |
| 输出格式 | PNG (保留元数据) / WebP (前端展示) |
| 单次推理步数 | 20-25 steps (StableHair) + 10-15 steps (精修) |
| 每用户生成数量 | 建议 5-10 款发型，可配置 |

### 1.4 批量生成策略

**推荐：串行生成 + 共享 Face Embedding**

1. **预计算阶段（一次）**：提取用户 FaceID embedding、InsightFace 关键点、生成光头底图
2. **并行阶段**：多款发型可基于同一光头底图并行迁移（如果 GPU 显存允许）
3. **精修阶段**：每款结果独立走 Inpainting + FaceDetailer

| 策略 | 显存需求 | 耗时/5款 | 适用场景 |
|-----|---------|---------|---------|
| 完全串行 | ~6-8 GB | ~60-90s | 低配 GPU、稳定优先 |
| 共享 embed + 串行采样 | ~8-10 GB | ~40-60s | **推荐方案** |
| 完全并行(5×batch) | ~20-24 GB | ~20-30s | A100/H100 高端卡 |

### 1.5 GPU 显存估算与硬件推荐

| 工作流配置 | 最低显存 | 推荐显存 | 参考 GPU |
|-----------|---------|---------|---------|
| SD1.5 + StableHair (单路) | 6 GB | 8 GB | RTX 3060 / RTX 4060 |
| SD1.5 + StableHair + IP-Adapter | 8 GB | 10-12 GB | RTX 3080 / RTX 4070 |
| SD1.5 + 并行2路 | 12 GB | 16 GB | RTX 4080 / A4000 |
| SDXL + 并行多路 | 16 GB | 24 GB | RTX 4090 / A5000 |
| Flux.1-dev + Inpainting | 24 GB | 32-48 GB | A100 40GB / A6000 |

> 实测参考：FLUX.1-dev + Alimama Inpainting ControlNet @1024px，FP8 量化需 **~27GB VRAM** (官方数据)。本项目若基于 SD1.5 + StableHair，8-12GB 显存即可流畅运行。

---

## 二、大模型文案点评方案

### 2.1 候选模型对比

| 模型 | 输入$/1M | 输出$/1M | 文风特点 | 图片理解 | 推荐场景 |
|-----|---------|---------|---------|---------|---------|
| **GPT-4o** | $2.50 | $10.00 | 通用、理性、结构化 | ✅ 强 | 默认首选，综合能力强 |
| **Claude Sonnet 4** | $3.00 | $15.00 | 文艺、细腻、有感染力 | ✅ 强 | 高质感传播文案 |
| **Gemini 2.0 Flash** | $0.10 | $0.40 | 直接、信息密度高 | ✅ 强 + 视频 | 低成本批量生成 |
| **Gemini 2.0 Pro** | $1.25 | $10.00 | 深度分析、专业点评 | ✅ 强 | 专业风格点评 |
| **通义千问 Qwen-VL-Max** | ~$0.50 | ~$2.00 | 中文原生、网感强 | ✅ 强 | 中文社交媒体文案 |
| **DeepSeek V3** | $0.28 | $0.42 | 逻辑清晰、性价比高 | ✅ 中等 | 预算敏感场景 |

### 2.2 成本估算（单张发型图）

假设 Prompt 设计：上传图片 + 要求生成 1 段 150 字中文点评

| 模型 | 输入 Token | 输出 Token | 单次成本 | 5款发型/用户 |
|-----|-----------|-----------|---------|-------------|
| GPT-4o | ~2,000 | ~500 | ~$0.010 | ~$0.05 |
| Claude Sonnet 4 | ~2,000 | ~500 | ~$0.014 | ~$0.07 |
| Gemini 2.0 Flash | ~2,000 | ~500 | ~$0.0004 | ~$0.002 |
| 通义千问 VL-Max | ~2,000 | ~500 | ~$0.002 | ~$0.01 |
| DeepSeek V3 | ~2,000 | ~500 | ~$0.0008 | ~$0.004 |

> **推荐策略**：默认用 **Gemini 2.0 Flash** 做批量生成（成本近乎免费），对精选/付费用户提供 **Claude Sonnet 4** 或 **GPT-4o** 升级版文案，形成分级体验。

### 2.3 Prompt 模板设计思路

**核心设计原则**：
1. **角色锚定**：给每个模型赋予固定人设（如 "时尚杂志主编"、"毒舌造型师"、"温柔闺蜜"），确保文风差异化
2. **输出约束**：强制指定字数、emoji 使用规则、话题标签格式
3. **视觉元素提取**：要求模型先描述观察到的发型特征（卷度、发色、层次感），再给出点评
4. **传播力优化**：结尾必须有一句 "金句" 适合发朋友圈/小红书

**示例 Prompt 框架**：
```
你是一位[角色人设]，请对这张 AI 生成的发型试戴图进行点评。

要求：
- 先简要描述发型的视觉特征（2-3句）
- 给出适合的脸型/气质/场合建议
- 用轻松有网感的语气，适当使用 emoji
- 结尾给一句适合发朋友圈的短文案
- 总字数 120-180 字，中文输出

图片已上传，请直接分析。
```

### 2.4 并发调用策略

- 每款发型独立调用一次 LLM（无依赖关系）
- 前端/后端使用 `Promise.all()` 并行请求，5 款发型同时生成
- 建议设置 **10s 超时** 和 **3 次降级重试**（Flash → GPT-4o → 本地缓存模板）

---

## 三、技术栈推荐

### 3.1 ComfyUI 部署方案

| 方案 | 单价(约) | 优缺点 | 推荐度 |
|-----|---------|-------|-------|
| **本地/自有服务器** | 硬件一次性投入 | 完全可控、无按量费用；需运维能力 | ⭐⭐⭐ 长期运营 |
| **RunPod Serverless** | RTX 4090 ~$0.44/hr, H100 ~$1.50/hr | 冷启动 20-30s，按秒计费，生态成熟 | ⭐⭐⭐⭐⭐ **首推** |
| **ViewComfy** | 按需定价 | 专做 ComfyUI API 化，自动扩缩容 | ⭐⭐⭐⭐ 快速上线 |
| **ComfyICU** | $10/月起 + 按秒计费 | 零运维，工作流即 API，99.9% SLA | ⭐⭐⭐⭐ 无运维团队 |
| **Fal.ai** | 按调用计费 | 开发者体验好，但 ComfyUI 支持较新 | ⭐⭐⭐ 尝鲜 |
| **阿里云/腾讯云 GPU** | ~¥8-20/小时 | 国内合规、低延迟；价格偏高 | ⭐⭐⭐ 国内用户优先 |

> **综合推荐**：MVP 阶段用 **RunPod Serverless** 或 **ComfyICU**，日活稳定后迁移到 **自有服务器/云厂商包年** 降低成本。

### 3.2 前端推荐

| 方案 | 优点 | 缺点 | 结论 |
|-----|------|------|------|
| **Next.js 14+ (App Router)** | SSR/SSG/ISR 全支持，Image 组件自动优化，Vercel 部署零配置，生态最大 | 学习曲线略陡，Server Components 有认知成本 | ✅ **首选** |
| Nuxt 3 | Vue 生态，Nitro 服务端强大，开发体验好 | 社区资源小于 React，招聘面窄 | 备选 |
| SvelteKit | 包体最小，性能最好 | 生态较小，长期维护风险 | 不推荐 |

**选择 Next.js 的核心原因**：
- 分享页需要 **SSR/SSG + OG Image 动态生成**，Next.js 的 `opengraph-image.tsx` 和 `metadata` API 是最佳选择
- 图片-heavy 应用，Next.js Image 组件自动提供 WebP/AVIF 转换、懒加载、响应式尺寸
- Vercel/腾讯云/阿里云均可一键部署

### 3.3 后端推荐

| 方案 | 优点 | 缺点 | 适用场景 |
|-----|------|------|---------|
| **Node.js + Hono/Fastify** | 与前端统一 TS 栈，I/O 性能优异，JSON 处理快 | CPU 密集任务弱于 Python | ✅ **首选**（本项目 I/O 为主）|
| Python + FastAPI | AI 生态原生，自动文档，类型安全 | 与前端语言不一致，团队成本 | 若后端深度参与模型训练/微调 |
| Next.js API Routes | 全栈一体化，部署简单 | 长时间请求(ComfyUI)易超时 | 仅适合轻量代理层 |

**推荐架构**：
- **BFF 层**: Next.js API Routes / Route Handlers → 处理用户认证、图片上传、结果聚合
- **异步任务层**: Node.js + BullMQ (Redis) → 管理 ComfyUI 推理队列（单张 30-60s，必须异步）
- **ComfyUI 层**: 独立 GPU 实例，通过 REST API / WebSocket 对接

### 3.4 分享页技术方案

| 需求 | 技术方案 |
|-----|---------|
| 每个结果生成独立分享链接 | Next.js Dynamic Route (`/share/[resultId]`) |
| OG 图片（微信/微博卡片预览） | `@vercel/og` (Satori) 动态生成带用户头像和发型的分享图 |
| SEO 优化 | SSG 预渲染 + 结构化数据 (Schema.org ImageObject) |
| 短链接 | 自建短链服务或集成 Bitly |

---

## 四、整体架构草案

### 4.1 数据流图 (Mermaid)

```mermaid
flowchart TD
    subgraph User["用户端"]
        A[手机/PC 浏览器] -->|上传人脸照片| B[Next.js 前端]
        B -->|查看结果| C[分享页 /share/:id]
    end

    subgraph Edge["边缘/CDN"]
        D[Vercel Edge / CDN] -->|静态资源| B
        D -->|OG Image| C
    end

    subgraph Backend["后端服务"]
        B -->|POST /api/generate| E[Next.js API Routes<br/>BFF + 认证]
        E -->|投递任务| F[BullMQ Job Queue<br/>Redis]
        F -->|消费任务| G[Node.js Worker]
    end

    subgraph AI["AI 推理层"]
        G -->|调用| H[ComfyUI GPU 实例<br/>RunPod / 本地]
        H -->|返回图片| G
        G -->|并发调用| I[LLM API 集群]
        I -->|GPT-4o / Claude / Gemini| J[发型点评文案]
    end

    subgraph Storage["存储层"]
        G -->|写入| K[(Cloudflare R2<br/>/ AWS S3)]
        G -->|写入| L[(PostgreSQL<br/>任务元数据 + 用户数据)]
        K -->|读取| C
    end

    H -.->|模型文件| M[HuggingFace<br/>模型仓库]
```

### 4.2 关键接口定义

```typescript
// POST /api/generate — 提交生成任务
interface GenerateRequest {
  userImage: string;        // base64 或预上传 URL
  hairStyles: string[];     // 发型参考图 ID 列表
  options?: {
    faceStrength?: number;  // IP-Adapter 强度 0-1
    upscale?: boolean;      // 是否上采样
    reviewModel?: 'gemini' | 'gpt4o' | 'claude'; // 文案模型
  };
}

interface GenerateResponse {
  jobId: string;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  estimatedTime: number;    // 秒
}

// GET /api/jobs/:id — 查询任务状态
interface JobStatusResponse {
  jobId: string;
  status: string;
  progress?: number;        // 0-100
  results?: {
    hairStyleId: string;
    imageUrl: string;
    reviewText: string;
    modelUsed: string;
  }[];
}

// GET /share/:resultId — 分享页 (SSG + OG)
```

### 4.3 存储方案

| 数据类型 | 存储方案 | 理由 |
|---------|---------|------|
| 原始用户上传图 | R2/S3 + 7天自动清理 | 低成本对象存储，保护隐私 |
| 生成结果图 | R2/S3 + CDN | 长期保存，CDN 加速访问 |
| 任务元数据 | PostgreSQL (Supabase/Neon) | 关系型查询，用户-任务-结果关联 |
| 队列状态 | Redis (Upstash/自建) | BullMQ 依赖，轻量高速 |
| 模型缓存 | GPU 实例本地 NVMe | ComfyUI 模型热加载 |

---

## 五、仓库目录结构建议

```
ComfyHair/
├── workflows/                  # ComfyUI 工作流 JSON
│   ├── hair_transfer_base.json # StableHair + IP-Adapter 基础工作流
│   └── hair_transfer_batch.json# 批量生成变体
├── frontend/                   # Next.js 前端
│   ├── app/
│   │   ├── page.tsx            # 主页面（上传 + 结果展示）
│   │   ├── share/[id]/page.tsx # 分享页（SSG）
│   │   └── api/generate/route.ts
│   └── components/
├── backend/                    # Node.js 后端服务
│   ├── src/
│   │   ├── queue/              # BullMQ 队列定义
│   │   ├── workers/            # ComfyUI 调用 Worker
│   │   ├── llm/                # 大模型封装客户端
│   │   └── storage/            # S3/R2 上传下载
│   └── Dockerfile
├── comfyui-api/                # ComfyUI 部署配置（可选独立目录）
│   ├── Dockerfile
│   ├── extra_model_paths.yaml
│   └── download-models.sh
├── docs/                       # 设计文档和 RFC
└── docker-compose.yml          # 本地开发一键启动
```

---

## 六、成本估算汇总（月度）

假设：日活 1,000 用户，每用户平均生成 5 款发型

| 项目 | 方案 | 月成本(估算) |
|-----|------|-------------|
| ComfyUI GPU 推理 | RunPod Serverless (RTX 4090) | $800-1,200 |
| 对象存储 + CDN | Cloudflare R2 (免流量费) | $20-50 |
| 数据库 | Supabase/Neon 免费档-入门档 | $0-25 |
| LLM 文案 (Gemini Flash) | 150K 次调用/月 | ~$60 |
| LLM 文案 (GPT-4o 备选) | 150K 次调用/月 | ~$1,500 |
| 前端托管 | Vercel Pro | $20 |
| **合计 (Gemini 方案)** | | **~$900-1,300/月** |
| **合计 (全 GPT-4o)** | | **~$2,300-2,700/月** |

> **降本建议**：LLM 层用 Gemini Flash 做默认，GPT-4o/Claude 做付费增值；ComfyUI 日活稳定后购买包月 GPU 实例可降低 30-50% 推理成本。

---

## 七、风险分析

| 风险 | 等级 | 缓解措施 |
|-----|------|---------|
| StableHair 仅支持 SD1.5，分辨率有限 | 中 | 输出后接 4x 超分模型；或调研 SDXL 兼容方案 |
| ComfyUI 工作流版本兼容性 | 中 | 锁定 ComfyUI + 节点版本，用 Dockerfile 固化环境 |
| 用户上传非正面照导致效果差 | 低 | 前端加人脸角度检测，不符合要求即时提示 |
| GPU 云厂商价格波动/断供 | 低 | 保持 RunPod + 自建双部署能力，工作流 JSON 通用 |
| LLM API 限流/不可用 | 低 | 多厂商 fallback 链 + 本地模板兜底 |
| 用户隐私/图片安全 | 中 | 7 天自动删除原图，结果图 CDN 加签名 URL |

---

## 八、推荐结论

- **首选 ComfyUI 方案**：`ComfyUI_StableHair_ll` + `IP-Adapter FaceID Plus V2` + `ControlNet Inpainting`，基于 SD1.5，8-12GB 显存可跑
- **首选文案模型**：默认 `Gemini 2.0 Flash`（成本近乎为零），付费层用 `Claude Sonnet 4` 或 `GPT-4o`
- **首选前端**：`Next.js 14+` (App Router)，利用 SSR/OG Image 做社交分享
- **首选后端**：`Node.js` 全栈统一，异步队列用 `BullMQ + Redis`
- **首选部署**：MVP 用 `RunPod Serverless` 或 `ComfyICU`；稳定后切自有 GPU 服务器

---

## 参考资料

1. ComfyUI_StableHair_ll 节点文档: https://github.com/lldacing/ComfyUI_StableHair_ll
2. Stable-Hair 原论文/项目: https://github.com/Xiaojiu-z/Stable-Hair
3. IP-Adapter FaceID 模型说明: https://stable-diffusion-art.com/ip-adapter/
4. FLUX.1 Inpainting ControlNet (Alimama): https://github.com/alimama-creative/FLUX-Controlnet-Inpainting
5. RunComfy Serverless API 文档: https://docs.runcomfy.com/serverless/introduction
6. ComfyUI-API (开源部署方案): https://github.com/SaladTechnologies/comfyui-api
7. ViewComfy (ComfyUI API 化): https://www.viewcomfy.com/deploy-comfyui
8. OpenAI / Anthropic / Google API Pricing (2025-2026): https://openai.com/pricing, https://anthropic.com/pricing, https://ai.google.dev/pricing
9. Next.js App Router + OG Image: https://nextjs.org/docs/app/api-reference/file-conventions/metadata/opengraph-image
10. RunPod GPU Cloud Pricing (2026): https://computeprices.com/compare/
