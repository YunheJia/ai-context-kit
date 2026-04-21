# Quick Index

> 目标: 让 AI 和开发者先缩小模块范围，再读取源码片段，避免默认全项目扫描。

## 使用顺序

1. 先读本文件，确定本次需求属于哪个模块。
2. 再读对应模块的 `file-manifest.md`，只锁定首轮候选文件。
3. 仅在需要时再读取目标文件的局部片段，不默认全文展开大文件。

## 核心模块

| 模块 | 路径 | 主要职责 | 首轮应读 |
| --- | --- | --- | --- |
| FreeChat | `assets/freechat/` | 自由聊天主链路，含消息发送、SSE、语音、多媒体消息、主题和弹窗编排 | `docs/ai-context/freechat/file-manifest.md` |
| ChatMemory | `assets/chatMemory/` | 记忆玩法、时间书、探索、回顾等链路 | `docs/modules/chat-memory.md` |
| ChatSupport | `assets/freechat/chatSupport/` | 聊天消息列表、消息项、多模态资源、滚动容器 | `docs/modules/chat-support.md` |
| Basic | `assets/basic/` | 页面流转、通用业务组件、基础交互 | `docs/modules/basic.md` |
| Engine | `assets/engine/` | 引擎封装、BaseController/BaseView、工具类 | `docs/modules/engine.md` |
| Common Scripts | `assets/scripts/` | 通用网络、连接层、跨模块脚本 | `docs/modules/common.md` |
| Loading | `loading/` | 启动页与构建相关内容 | `docs/modules/loading-and-build.md` |

## 高频需求到模块映射

| 需求/现象 | 优先模块 | 首轮建议文件 |
| --- | --- | --- |
| 自由聊天首屏、初始化、聊天主流程 | `FreeChat` | `FreeChatLaunch.ts`、`FreeChatCtrl.ts`、`FreeChat.ts`、`FreeChatData.ts` |
| AI 流式回复、连接中断、心跳、重连 | `FreeChat` | `FreeChatSSE.ts`、`FreeChatApi.ts`、`FreeChatCtrl.ts` |
| TTS / STT / 语音条播放互斥 | `FreeChat` + `ChatSupport` | `FreeChatVoiceMgr.ts`、`item.ocVoice.ts`、`item.ocOld.ts`、`FreeChatSSE.ts` |
| 图片/视频/多模态资源加载与释放 | `ChatSupport` | `Item.MediaBase.ts`、具体 `item.*.ts`、相关测试 |
| 话题、引导、弹窗、小面板 | `FreeChat` | 对应 `*Ctrl.ts` + `ui/*.ts` |
| 基类行为、生命周期、通用注入 | `Engine` | `BaseController`、`BaseView`、相关工具类 |

## 首轮检索规则

- 默认只在一个业务模块内检索，不要直接扫描整个仓库。
- 第一轮最多锁定 `3-8` 个文件: 当前目标文件、直接依赖、关联测试。
- 对超大文件只按符号或片段读取，禁止默认全文读取。
- 优先读已有文档和测试，再决定是否扩展到实现层。

## 扩容条件

仅在出现下列情况时再扩大检索范围:

- 涉及公共类型、枚举、事件定义
- 涉及 API 返回结构或 SSE 协议
- 涉及跨模块事件流或页面装配
- 现有测试和局部代码无法解释现象
- 目标改动已经落到公共基础层

## 大文件约束

| 文件 | 约束 |
| --- | --- |
| `assets/freechat/script/controller/FreeChatCtrl.ts` | 禁止默认全文读取，只按函数名、字段名、事件名、Handy 绑定点读取局部片段 |
| `assets/freechat/script/commonObject/FreeChatData.ts` | 状态字段很多，先搜索目标字段，再读局部片段 |
| `assets/freechat/script/commonStatic/FreeChatApi.ts` | 先按 API 名检索，不要整文件展开 |
| `assets/freechat/web/FreeChatResponse.ts` | 自动生成文件，除非核对类型字段，否则不要作为首轮上下文 |

## 当前已落地的 AI 索引

- `docs/ai-context/quick-index.md`
- `docs/ai-context/freechat/file-manifest.md`

## 维护规则

- 只维护“开发高频 + 首轮检索”信息，不追求全仓百科全书。
- 每次修改热点文件时，顺手更新对应职责、测试映射或检索建议。
- 如果文档开始变长，优先拆分模块文档，而不是继续堆到一个总文件里。
