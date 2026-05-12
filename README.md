# ComfyHair 🎨

AI 驱动的发型试戴应用。上传一张正面人脸照片，即可生成多种发型的试戴效果，并附带 AI 点评文案。

## 项目简介

ComfyHair 基于 [ComfyUI](https://github.com/comfyanonymous/ComfyUI) 工作流实现高质量的发型迁移生成，结合多模态大模型（Gemini / GPT-4o / Claude）为每款发型生成个性化点评文案。

## 技术栈

| 层 | 技术 |
|---|---|
| 前端 | Next.js 16 + React 19 + Tailwind CSS + shadcn/ui |
| 后端 | FastAPI + SQLAlchemy + Alembic |
| 任务队列 | Celery + Redis |
| 数据库 | PostgreSQL 15 |
| AI 推理 | ComfyUI (StableHair + IP-Adapter FaceID) |
| 对象存储 | AWS S3 / Cloudflare R2 (可选本地存储) |

## 目录结构

```
ComfyHair/
├── workflows/          # ComfyUI 工作流 JSON
├── frontend/           # Next.js 前端代码
├── backend/            # FastAPI 后端代码
├── docs/               # 设计文档与 RFC
├── docker-compose.yml  # 本地开发一键启动
└── README.md           # 本文件
```

## 快速开始

### 1. 克隆仓库

```bash
git clone https://github.com/ykwok/ComfyHair.git
cd ComfyHair
```

### 2. 配置环境变量

```bash
cp .env.example .env
cp .env.local.example frontend/.env.local
# 编辑 .env 和 frontend/.env.local，填入必要的配置
```

### 3. 一键启动所有服务

```bash
docker-compose up -d
```

服务将启动在以下端口：

| 服务 | 端口 | 说明 |
|---|---|---|
| Frontend | [http://localhost:3000](http://localhost:3000) | Next.js 开发服务器 |
| Backend API | [http://localhost:8000](http://localhost:8000) | FastAPI + 自动文档 |
| API Docs | [http://localhost:8000/docs](http://localhost:8000/docs) | Swagger UI |
| PostgreSQL | `localhost:5432` | 数据库 |
| Redis | `localhost:6379` | 缓存 / 消息队列 |
| ComfyUI (可选) | [http://localhost:8188](http://localhost:8188) | 本地 ComfyUI 实例 |

### 4. 前端独立开发（可选）

```bash
cd frontend
npm install
npm run dev
```

### 5. 后端独立开发（可选）

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

## 环境变量说明

详见 `.env.example` 和 `.env.local.example` 文件中的注释。

## CI/CD

本项目使用 GitHub Actions 进行持续集成：

- **触发条件**：`push` 到 `main` 分支 或 `PR` 到 `main`
- **前端检查**：lint + build
- **后端检查**：pytest + mypy
- **Docker 构建验证**：frontend 和 backend 镜像构建

## 贡献

欢迎提交 Issue 和 PR。

## License

MIT
