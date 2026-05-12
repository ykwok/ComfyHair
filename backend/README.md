# HairstyleGen Backend

AI 发型生成后端服务。

## 技术栈

- Python 3.12+
- FastAPI + Pydantic v2
- SQLAlchemy 2.0 + Alembic
- PostgreSQL / SQLite
- Celery + Redis
- ComfyUI (本地/RunPod/ComfyICU)
- Gemini / GPT-4o / Claude (LLM 文案生成)

## 快速开始

```bash
# 1. 创建虚拟环境
uv venv
source .venv/bin/activate

# 2. 安装依赖
uv pip install -r requirements.txt

# 3. 运行数据库迁移
alembic upgrade head

# 4. 初始化发型数据
python seed_hairstyles.py

# 5. 启动 API 服务
uvicorn app.main:app --reload --port 8000

# 6. 启动 Celery Worker（新终端）
celery -A app.tasks.celery_app worker --loglevel=info
```

## 环境变量

复制 `.env.example` 为 `.env` 并填写必要配置：

```bash
cp .env.example .env
```

### 核心配置

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `DATABASE_URL` | 数据库连接串 | `sqlite:///./hairstylegen.db` |
| `REDIS_URL` | Redis 连接串 | `redis://localhost:6379/0` |
| `STORAGE_TYPE` | 存储后端 (`local`/`s3`) | `local` |

### ComfyUI 配置

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `COMFYUI_MODE` | 推理模式 (`local`/`runpod`/`comfyicu`) | `local` |
| `COMFYUI_API_URL` | 本地 ComfyUI 地址 | `http://localhost:8188` |
| `RUNPOD_API_KEY` | RunPod API Key | - |
| `RUNPOD_ENDPOINT_ID` | RunPod Endpoint ID | - |
| `COMFYICU_API_KEY` | ComfyICU API Key | - |
| `COMFYICU_ENDPOINT_ID` | ComfyICU Endpoint ID | - |

### LLM 配置

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `GEMINI_API_KEY` | Google Gemini API Key | - |
| `OPENAI_API_KEY` | OpenAI API Key | - |
| `ANTHROPIC_API_KEY` | Anthropic API Key | - |
| `LLM_TIMEOUT` | LLM 请求超时（秒） | `10` |
| `LLM_MAX_RETRIES` | LLM 重试次数 | `3` |

> **降级策略**：未配置 API Key 时，LLM 文案会自动降级到本地缓存模板，不会阻塞主流程。

## API 文档

启动后访问 http://localhost:8000/docs

## 核心端点

- `POST /api/v1/generations` — 创建发型生成任务
- `GET /api/v1/generations/{task_id}` — 查询任务状态（含进度、效果图、多模型点评）
- `POST /api/v1/generations/{task_id}/share` — 创建分享链接
- `GET /api/v1/share/{share_id}` — 获取分享内容
- `GET /api/v1/hairstyles` — 获取发型列表

## Celery Worker 任务

- `run_generation_task` — 异步执行 ComfyUI 推理 + LLM 点评生成
  - 每款发型独立提交一次推理任务
  - 并发调用多个 LLM 模型生成差异化点评
  - 支持任务进度回调 (`self.update_state`)
  - 图片后处理：自动转 WebP、生成缩略图
  - 失败时自动重试 3 次，最终降级到 mock 结果

- `generate_model_review` — 独立 LLM 点评生成任务

## ComfyUI 工作流

工作流 JSON 位于 `workflows/hair_transfer_base.json`，基于 StableHair + IP-Adapter FaceID 方案。运行前请确保：

1. **本地模式**：ComfyUI 服务运行在 `http://localhost:8188`，且已安装 StableHair、IP-Adapter FaceID 相关节点和模型
2. **RunPod 模式**：已创建 RunPod Serverless Endpoint，并将工作流部署到该端点
3. **ComfyICU 模式**：已在 ComfyICU 平台部署工作流并获取 Endpoint ID

## Docker 部署

```bash
docker-compose up --build
```
