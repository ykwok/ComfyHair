# ComfyUI Workflows

此目录存放 ComfyUI 工作流 JSON 文件。

## 工作流列表

| 文件名 | 说明 |
|-------|------|
| `hair_transfer_base.json` | StableHair + IP-Adapter FaceID 基础发型迁移工作流 |
| `hair_transfer_batch.json` | 批量生成变体（共享 Face Embedding） |

## 模型依赖

运行工作流前请确保 ComfyUI 已安装以下节点和模型：

- [ComfyUI_StableHair_ll](https://github.com/lldacing/ComfyUI_StableHair_ll)
- [IP-Adapter FaceID Plus V2](https://huggingface.co/h94/IP-Adapter-FaceID)
- [ControlNet Inpainting](https://huggingface.co/lllyasviel/ControlNet-v1-1)
- [InsightFace (AntelopeV2)](https://github.com/deepinsight/insightface)
