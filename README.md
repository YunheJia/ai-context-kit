# AI Context Kit

> 一个可分发的低 token 上下文治理包，用来把 Cursor 规则和 AI 索引文档安装到目标仓库。

## 这是什么

这个目录把当前仓库已经验证过的两类内容打包到了一起：

1. `.cursor/rules/` 下的规则文件
2. `docs/ai-context/` 下的索引和模块 manifest

安装后，Cursor/Agent 会直接从目标仓库读取这些规则和文档。

如果你只想看最短上手路径，可以直接看 `USAGE.md`。

## 为什么要使用

在大仓库里直接让 AI 全量扫代码，常见问题是：

- 首轮 token 消耗高
- 大文件噪音太多，真正有价值的片段被淹没
- 容易把症状当根因，反复扩容和返工
- 同类问题每次都重新探索，没有复用上一次的定位路径

### 当前项目的真实现状

这套工具不是凭空设计出来的，而是针对当前项目的真实痛点抽出来的。

以 `freechat` 模块为例：

- `assets/freechat/script/controller/FreeChatCtrl.ts` 目前已经超过 `7000` 行，实际在当前仓库里约 `7800+` 行
- `FreeChatCtrl.ts` 承担了大量主流程编排、消息发送接收、子控制器装配、页面生命周期、SSE 相关联动
- 绝大多数功能开发、线上 bug 排查、联动问题分析，最后都会回到 `FreeChatCtrl.ts` 或它的直接上下游
- 除了 `FreeChatCtrl.ts`，`FreeChatData.ts`、`FreeChatResponse.ts`、`FreeChatApi.ts` 这类文件也都偏大，进一步放大了首轮上下文成本

这会带来一个非常典型的问题：

- AI 一旦默认全文展开 `FreeChatCtrl.ts`，很容易先吞进大量噪音
- 但如果完全不看它，又会遗漏很多真实根因

所以这个项目真正需要的，不是“永远别看大文件”，而是：

1. 先通过 `quick-index` 和 `file-manifest` 把范围收窄
2. 首轮只切 `FreeChatCtrl.ts` 相关的局部片段
3. 只有在确认问题确实跨层、跨协议、跨状态流时，再继续扩容

这也是 `ai-context-kit` 存在的直接原因之一：  
**像 `FreeChatCtrl.ts` 这种超大主控文件，既绕不开，又不能一上来全文读。**

一句话说：

**不是少看代码，而是先看最值钱的代码。**

## 目录结构

```text
ai-context-kit/
├── README.md
├── install.sh
├── manifest.json
└── templates/
    ├── .cursor/
    │   └── rules/
    │       ├── low-token-context-routing.mdc
    │       └── context-expansion-guardrails.mdc
    └── docs/
        └── ai-context/
            ├── README.md
            ├── quick-index.md
            └── freechat/
                └── file-manifest.md
            # 后续可继续增加更多模块文档
```

## 常用命令

如果你已经把 `ai-context-kit` 下载到本地，推荐在目标项目根目录执行：

```bash
npm exec --prefix ./ai-context-kit ai-context-kit -- install .
npm exec --prefix ./ai-context-kit ai-context-kit -- install --token-optimize .
npm exec --prefix ./ai-context-kit ai-context-kit -- install --no-token-optimize .
npm exec --prefix ./ai-context-kit ai-context-kit -- disable .
npm exec --prefix ./ai-context-kit ai-context-kit -- enable .
npm exec --prefix ./ai-context-kit ai-context-kit -- uninstall .
npm exec --prefix ./ai-context-kit ai-context-kit -- status .
```

命令含义：

- `install`：安装规则和索引，并写入受管文件状态
- `install --token-optimize`：安装后强制启用低 token 策略
- `install --no-token-optimize`：安装但默认不启用低 token 策略
- `disable`：临时停用已安装的规则和索引，但保留状态和备份
- `enable`：重新启用之前停用的规则和索引
- `uninstall`：卸载并尽量恢复安装前备份
- `status`：查看当前项目是否已安装、是否启用、受管文件数量

## 为什么它能省 token

因为它本质上是在压缩“首轮上下文成本”：

- 不再默认全文展开超大文件
- 不再默认全仓搜索
- 优先读取索引、manifest 和局部片段
- 只有在局部无法解释问题时才扩容

### 典型收益不是来自“模型更强”

而是来自：

- 首轮读得更少
- 首轮读得更准
- 少走错方向
- 少做无效扩容

## token 节省参考值

以下是基于当前 `freechat` 模块体量的粗估参考值，不是精确账单值，但足以帮助团队判断收益区间。

### 主流程 / 初始化 / 状态流问题

- 无策略直接展开主链路核心文件：约 `9.7 万 - 18.1 万 token`
- 当前策略首轮只读索引 + manifest + 局部片段：约 `0.3 万 - 0.9 万 token`
- 首轮节省：约 `90% - 97%`

### 语音 / TTS / SSE 联动问题

- 无策略直接展开 `VoiceMgr + item.ocVoice + item.ocOld + SSE + Api`：约 `2.3 万 - 4.3 万 token`
- 当前策略先按 manifest 读取局部片段：约 `0.2 万 - 0.6 万 token`
- 首轮节省：约 `70% - 90%`

### 已知文件、已知方法的小问题

- 直接读目标片段：通常约 `300 - 1200 token`
- 如果额外补读 `quick-index + manifest`：固定成本会增加 `1000 - 2500 token`

结论：

- **中大型问题**：通常节省 `70% - 95%`
- **主链路重问题**：常见节省 `90%+`
- **小问题**：收益可能不大，最优方式往往是直接看目标片段

### 准确率

| 指标 | 无策略 | 当前策略 | 当前策略 + 方法级索引 |
| --- | --- | --- | --- |
| 首次命中率 | `35% - 60%` | `60% - 80%` | `70% - 90%` |
| 首轮结论正确率 | `45% - 70%` | `70% - 85%` | `75% - 90%` |

### 如何理解这些数字

- 中大型问题，收益通常非常明显
- 小问题本来上下文需求就少，所以收益相对有限
- 如果 manifest 过期、索引不准、扩容太晚，这些收益会下降

## 常见问题

### Q1：只把这个目录传给别人，别人就能直接用吗？

不能。  
还需要在目标仓库执行一次安装，把模板真正落到目标仓库里。

### Q2：它会不会强行一直少看代码，导致误判？

不会。  
这套策略不是“永远少看”，而是“默认先最小化，必要时立即扩容”。规则里已经定义了必须扩容的信号。

### Q3：它适合所有问题吗？

不完全是。  
它更适合中大型问题、跨层问题、大文件问题。对已经知道文件和方法的小问题，直接看目标片段通常更高效。

### Q4：后续新增更多模块文档，需要改安装脚本吗？

不需要。  
现在安装逻辑已经会递归同步 `templates/docs/ai-context/**`。

### Q5：不想临时 clone，能直接下载 ZIP 吗？

可以。  
下载 ZIP 后，把目录解压出来，再运行 CLI 或 `install.sh` 即可。

### Q6：原来的 `install.sh` 还能用吗？

可以。  
`install.sh` 现在保留为兼容包装层，内部会转发到 Node CLI。

## 建议的团队使用方式

推荐这样在团队里落地：

1. 先在一个高频模块试点，比如 `freechat`
2. 连续记录 `10-20` 个真实排查会话
3. 统计：
   - 是否用了 `quick-index`
   - 是否用了 `file-manifest`
   - 首轮候选文件数
   - 是否发生扩容
   - 是否返工
   - 根因是否在首轮候选范围内
   - 定位耗时
4. 再把参考值替换成团队自己的真实数据

这样后续对外推广时，说服力会更强。

## 后续可扩展

如果后面你要把它做成真正的 CLI，可以继续在这个目录基础上扩展：

- 增加 `mode` 配置和切换脚本
- 增加 `scan` 自动生成 manifest
- 增加 `update` 同步模板版本
