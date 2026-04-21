# FreeChat File Manifest

> 路径: `assets/freechat/`
>
> 目标: 提供 `freechat` 模块的首轮检索清单。该文档刻意只覆盖开发高频文件和关键检索入口，不追求穷举全部资源文件。

## 使用方式

1. 先根据需求现象找到对应分组。
2. 首轮只读取该分组下 `3-5` 个候选文件。
3. 如果仍无法定位，再按“何时扩容”规则增加上下文。

## 首轮必看

| 文件 | 类型 | 主要职责 | 什么时候先看 | 阅读方式 | 对应测试/备注 |
| --- | --- | --- | --- | --- | --- |
| `assets/freechat/FreeChatLaunch.ts` | Launch | 模块入口，负责初始化事件系统并拉起主控制器 | 进入页面失败、初始化链路、页面装配问题 | 可全文读 | 启动入口 |
| `assets/freechat/FreeChatEventCenter.ts` | EventCenter | 定义模块内事件名与载荷类型 | 事件名不清楚、跨组件通信问题 | 可全文读 | 事件字典 |
| `assets/freechat/script/controller/FreeChatCtrl.ts` | Main Controller | 主业务编排，负责初始化、消息发送接收、子控制器装配、页面生命周期 | 需要确认主流程、装配关系、生命周期顺序 | 只读局部片段 | 超大文件，禁止默认全文读 |
| `assets/freechat/script/ui/FreeChat.ts` | Main UI | 主界面视图与节点注入，承接列表、输入框、长按菜单等 UI 行为 | UI 节点、注入字段、视图绑定问题 | 按片段读 | 主 View |
| `assets/freechat/script/commonObject/FreeChatData.ts` | Data | 主状态模型，持有聊天、角色、主题、模式等状态 | 字段归属不清、状态流问题 | 先搜字段再读片段 | 超大数据对象 |
| `assets/freechat/script/commonObject/FreeChatMsgData.ts` | Data | 驱动消息列表的数据增删改查，与 `KKScrollerData` 协作 | 消息插入、更新、刷新列表问题 | 按方法读 | 列表数据入口 |
| `assets/freechat/script/commonObject/FreeChatSSE.ts` | CommonObject | SSE 连接、心跳、重连、消息分发 | 流式回复、连接中断、心跳异常 | 可先读关键方法 | 协议入口 |
| `assets/freechat/script/commonStatic/FreeChatApi.ts` | API | 封装 freechat 相关 HTTP 请求 | 不知道该调哪个接口、接口参数和返回问题 | 先搜 API 名 | API 清单很多 |
| `assets/freechat/script/commonStatic/FreeChatType.ts` | Type | 模块核心类型定义，如 `MsgType`、角色/关系/资源类型 | 结构不清、字段来源不清 | 先搜类型名 | 类型字典 |
| `assets/freechat/script/commonStatic/FreeChatConst.ts` | Const | 常量、枚举、模式定义、Prefab 路径等 | 枚举值、状态值、常量引用问题 | 先搜常量名 | 常量字典 |

## 语音 / TTS / STT / 播放互斥

| 文件 | 类型 | 主要职责 | 什么时候看 | 阅读方式 | 对应测试/备注 |
| --- | --- | --- | --- | --- | --- |
| `assets/freechat/script/controller/FreeChatVoiceMgr.ts` | Controller Helper | 管理 TTS、语音条播放、语音转文字及互斥关系 | 语音问题首选入口 | 可读大部分实现 | `tests/unit/freechat/FreeChatVoiceMgr.tts.test.ts` |
| `assets/freechat/chatSupport/items/item.ocVoice.ts` | Item | 语音消息项，负责播放、暂停、恢复、UI 状态 | 语音条表现不对、点击行为异常 | 先搜播放相关方法 | 与 `FreeChatVoiceMgr` 联动 |
| `assets/freechat/chatSupport/items/item.ocOld.ts` | Item | OC 消息项，含 TTS 入口和部分播放状态回退逻辑 | TTS loading/success/失败态异常 | 只读相关片段 | 文件较大 |
| `assets/freechat/script/commonObject/FreeChatSSE.ts` | CommonObject | 承接服务端流式回写，可能影响 TTS 成功态回填 | TTS 成功但 UI 不更新、回写错乱 | 先搜目标事件 | 与语音结果联动 |
| `assets/freechat/script/commonStatic/FreeChatApi.ts` | API | 提供语音相关接口，如媒体转换 | 点击后接口失败、参数不符 | 按接口名检索 | 先查方法名再读 |

## 消息列表 / 多模态消息

| 文件 | 类型 | 主要职责 | 什么时候看 | 阅读方式 | 对应测试/备注 |
| --- | --- | --- | --- | --- | --- |
| `assets/freechat/chatSupport/items/Item.MediaBase.ts` | Base Item | 多模态消息的基类，管理加载状态、资源释放、重试 | 图片/视频/语音资源公共行为问题 | 可读关键方法 | `tests/unit/chatSupport/Item.MediaBase.test.ts` |
| `assets/freechat/chatSupport/items/item.ocImage.ts` | Item | OC 图片消息项 | 图片渲染、占位、错误态问题 | 局部读 | 依赖 `Item.MediaBase` |
| `assets/freechat/chatSupport/items/item.ocMediaVideo.ts` | Item | OC 视频消息项 | 视频类多模态问题 | 局部读 | 依赖 `Item.MediaBase` |
| `assets/freechat/chatSupport/items/item.video.ts` | Item | 通用视频消息项 | 普通视频消息渲染或播放问题 | 局部读 | 视具体消息类型决定 |
| `assets/freechat/chatSupport/items/Item.UIBase.ts` | Base Item | 文本/通用消息项基础行为 | 非多模态消息项公共行为问题 | 按需要读 | 与 `Item.MediaBase` 区分 |
| `assets/freechat/chatSupport/items/ItemPrefabFactory.ts` | Factory | 消息类型到 Prefab/Item 的映射工厂 | 新消息类型接入、渲染映射错误 | 可读关键分支 | 渲染入口之一 |
| `assets/freechat/chatSupport/scroller/KKScroller.ts` | Scroller | 自定义消息列表容器 | 列表刷新、回收、复用、滚动表现异常 | 按问题局部读 | 容器层 |
| `assets/freechat/chatSupport/scroller/KKScrollerData.ts` | Scroller Data | 滚动列表数据适配 | 消息数据更新后不生效 | 局部读 | 与 `FreeChatMsgData` 联动 |

## 话题 / 引导 / 小面板 / 辅助界面

| 文件 | 类型 | 主要职责 | 什么时候看 | 阅读方式 | 备注 |
| --- | --- | --- | --- | --- | --- |
| `assets/freechat/script/controller/TopicListPanelCtrl.ts` | Controller | 话题列表面板逻辑 | 话题列表、话题切换问题 | 局部读 | 配对 `TopicListPanel.ts` |
| `assets/freechat/script/controller/TopicChatHistoryCtrl.ts` | Controller | 话题聊天历史逻辑 | 历史消息回顾、切换历史问题 | 局部读 | 配对 `TopicChatHistory.ts` |
| `assets/freechat/script/controller/ChatNewGuideCtrl.ts` | Controller | 新手引导状态和流程 | 引导步骤、引导事件问题 | 局部读 | 配对 `ChatNewGuide.ts` |
| `assets/freechat/script/controller/RoleContentBoxCtrl.ts` | Controller | 角色信息内容盒 | 角色信息展示更新问题 | 局部读 | 配对 `RoleContentBox.ts` |
| `assets/freechat/script/controller/SwitchModeBtnCtrl.ts` | Controller | 短信/聊天模式切换 | 模式切换按钮或状态问题 | 局部读 | 配对 `SwitchModeBtn.ts` |
| `assets/freechat/script/controller/ChatTopRightBtnCtrl.ts` | Controller | 右上角按钮组逻辑 | 顶部按钮显示隐藏或交互问题 | 局部读 | 配对 `ChatTopRightBtn.ts` |
| `assets/freechat/script/controller/ChatTopMaskCtrl.ts` | Controller | 顶部渐变蒙层逻辑 | 顶部遮罩显示异常 | 局部读 | 配对 `ChatTopMask.ts` |
| `assets/freechat/script/controller/ImagePreviewCtrl.ts` | Controller | 图片预览逻辑 | 图片预览弹层问题 | 局部读 | 配对 `ImagePreviewPanel.ts` |
| `assets/freechat/script/controller/ChatBulbReplyCtrl.ts` | Controller | 灵感/气泡回复相关逻辑 | 灵感回复、气泡交互问题 | 局部读 | 配对 `ChatBulbReply.ts` |
| `assets/freechat/script/controller/ChatRepeatSayCtrl.ts` | Controller | 重说/重试相关小面板 | 重说能力或重复发送相关问题 | 局部读 | 配对 `ChatRepeatSay.ts` |

## 结束态 / 弹窗 / 奖励 / 边界视图

| 文件 | 类型 | 主要职责 | 什么时候看 | 阅读方式 | 备注 |
| --- | --- | --- | --- | --- | --- |
| `assets/freechat/script/dialog/EndDialogCtrl.ts` | Dialog Controller | 普通聊天结束弹窗 | 结束弹窗流程问题 | 局部读 | 配对 `EndDialogUI.ts` |
| `assets/freechat/script/dialog/AvgEndDialogCtrl.ts` | Dialog Controller | AVG 结束弹窗 | AVG 结束场景问题 | 局部读 | 配对 `AvgEndDialogUI.ts` |
| `assets/freechat/script/endView/EndViewCtrl.ts` | End View | 结束页逻辑 | 结束页显示或关闭问题 | 局部读 | 配对 `EndViewUI.ts` |
| `assets/freechat/script/talkReward/TalkRewardCtrl.ts` | Reward | 对话奖励逻辑 | 奖励弹层问题 | 局部读 | 配对 `TalkRewardUI.ts` |
| `assets/freechat/script/talkReward/ChatEndRewardCtrl.ts` | Reward | 聊天结束奖励逻辑 | 结束奖励问题 | 局部读 | 配对 `ChatEndRewardUI.ts` |
| `assets/freechat/script/loadFail/LoadFailCtrl.ts` | Fail View | 加载失败兜底视图 | 初始化失败、资源失败界面 | 局部读 | 配对 `LoadFailUI.ts` |
| `assets/freechat/script/themeFail/ThemeFailCtrl.ts` | Fail View | 主题失败视图 | 主题载入失败问题 | 局部读 | 配对 `ThemeFail.ts` |
| `assets/freechat/script/taskOver/TaskOverController.ts` | Flow UI | 任务完成逻辑 | 任务完成提示问题 | 局部读 | 任务态入口 |
| `assets/freechat/script/taskOverGray/TaskOverGrayCtrl.ts` | Flow UI | 灰态任务完成逻辑 | 灰态任务完成视图问题 | 局部读 | 配对 `TaskOverGrayUI.ts` |

## 工具 / 渲染 / 辅助能力

| 文件 | 类型 | 主要职责 | 什么时候看 | 阅读方式 | 备注 |
| --- | --- | --- | --- | --- | --- |
| `assets/freechat/script/commonObject/FreeChatReport.ts` | Report | 埋点与上报 | 行为埋点、曝光统计问题 | 局部读 | 非主流程首选 |
| `assets/freechat/script/core/FreeChatMessage.ts` | Core | 消息渲染/处理核心逻辑 | 消息转换、消息核心处理异常 | 局部读 | 核心但按需读 |
| `assets/freechat/script/inputRender/EditBoxExpand.ts` | Input | 自定义输入框行为 | 输入框高度、交互异常 | 局部读 | 输入链路 |
| `assets/freechat/script/inputRender/ChatFollowMgr.ts` | Input | 聊天跟随管理 | 键盘/输入框跟随问题 | 局部读 | 输入链路 |
| `assets/freechat/script/inputRender/InputBgRender.ts` | Input | 输入背景渲染 | 输入框背景渲染异常 | 局部读 | 输入链路 |
| `assets/freechat/script/util/FreeChatUtils.ts` | Util | 通用工具方法 | 找不到通用逻辑落点时 | 先搜方法名 | 工具集合 |
| `assets/freechat/script/util/MediaFitUtils.ts` | Util | 媒体尺寸适配 | 图片/视频适配显示问题 | 局部读 | 多媒体辅助 |
| `assets/freechat/script/util/FreeChatVideoDownloadManager.ts` | Util | 视频下载管理 | 视频缓存/下载问题 | 局部读 | 视频链路 |

## 测试映射

| 测试文件 | 覆盖重点 | 优先关联源码 |
| --- | --- | --- |
| `tests/unit/freechat/FreeChatVoiceMgr.tts.test.ts` | TTS 抢占、释放、互斥、结果回写 | `FreeChatVoiceMgr.ts` |
| `tests/unit/chatSupport/Item.MediaBase.test.ts` | 媒体三态、资源释放、重试 | `Item.MediaBase.ts` |
| `tests/integration/chatSupport/Item.MediaBase.integration.test.ts` | 池化回收、复用、生命周期 | `Item.MediaBase.ts`、具体 `item.*.ts` |
| `tests/integration/chatSupport/multimodal.e2e.test.ts` | 多模态链路集成表现 | `Item.MediaBase.ts`、多模态消息项 |

## 不建议首轮读取

| 文件/目录 | 原因 |
| --- | --- |
| `assets/freechat/script/controller/FreeChatCtrl.ts` 全文 | 文件过大，首轮只需按函数名或事件名定位 |
| `assets/freechat/script/commonObject/FreeChatData.ts` 全文 | 状态字段非常多，全文读取噪音大 |
| `assets/freechat/script/commonStatic/FreeChatApi.ts` 全文 | API 量大，先按接口名搜索更省 token |
| `assets/freechat/web/FreeChatResponse.ts` | 自动生成文件，只有字段对齐时才需要查看 |
| `assets/freechat/prefab/`、`texture/`、`animations/`、`effect/` | 资源量大，除非明确是资源问题，否则不应进入首轮上下文 |

## 何时扩容

- 当前问题同时涉及 `Ctrl + UI + SSE/API` 三层
- 需要确认事件链路或页面装配顺序
- 问题与具体消息项无关，而是列表容器或公共基类问题
- 局部代码与现有测试仍无法解释现象

## 维护建议

- 新增高频文件时，只补一行职责，不写成长文。
- 某个文件变成热点后，再单独为它补“方法级快速索引”。
- 如果某类问题常查同一组文件，优先补“场景到文件”的映射，而不是继续扩大全量清单。
