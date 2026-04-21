# AI Context Kit 使用说明

> 给团队同事的快速上手页，只保留最核心的三部分：这是什么、如何下载安装、如何使用。

## 1. 这是什么

`ai-context-kit` 是一套面向 Cursor / AI Agent 的上下文治理工具包，核心目标是：

- 让 AI 默认先看最有价值的少量上下文
- 避免一上来就全仓扫描、大文件全文展开
- 在必要时再受控扩容，而不是机械省 token

它当前主要由两部分组成：

1. `.cursor/rules/` 下的规则文件
2. `docs/ai-context/` 下的索引与模块 manifest

安装完成后，AI 会优先按这些规则和文档组织排查路径。

更完整的背景、收益、指标和 FAQ，请看 `README.md`。

## 2. 如何下载安装

Git 仓库地址：

- [https://github.com/YunheJia/ai-context-kit](https://github.com/YunheJia/ai-context-kit)

如果你当前就在目标项目根目录，推荐直接执行这一条命令：

```bash
tmp_dir="$(mktemp -d "${TMPDIR:-/tmp}/ai-context-kit.XXXXXX")" && git clone --depth 1 git@github.com:YunheJia/ai-context-kit.git "$tmp_dir" && npm exec --prefix "$tmp_dir" ai-context-kit -- install . && rm -rf "$tmp_dir"
```

这条命令会自动完成：

1. 临时下载 `ai-context-kit`
2. 安装规则和索引到当前项目
3. 安装完成后清理临时目录

默认情况下，`install` 会安装并启用低 token 策略。

如果你希望显式控制低 token 策略是否默认开启，也可以这样执行：

```bash
tmp_dir="$(mktemp -d "${TMPDIR:-/tmp}/ai-context-kit.XXXXXX")" && git clone --depth 1 git@github.com:YunheJia/ai-context-kit.git "$tmp_dir" && npm exec --prefix "$tmp_dir" ai-context-kit -- install --token-optimize . && rm -rf "$tmp_dir"

tmp_dir="$(mktemp -d "${TMPDIR:-/tmp}/ai-context-kit.XXXXXX")" && git clone --depth 1 git@github.com:YunheJia/ai-context-kit.git "$tmp_dir" && npm exec --prefix "$tmp_dir" ai-context-kit -- install --no-token-optimize . && rm -rf "$tmp_dir"
```

- `--token-optimize`：安装后强制启用低 token 策略
- `--no-token-optimize`：安装后默认停用低 token 策略，后续可再执行 `enable`

推荐理解成：

- `install .`：安装并启用
- `install --token-optimize .`：显式安装并启用
- `install --no-token-optimize .`：安装但先不启用

## 3. 如何使用

安装完成后，不需要单独启动服务，也不需要额外执行命令。

只要在目标仓库里正常使用 Cursor / AI Agent 即可，规则会由 AI 直接读取。

### 常用管理命令

如果你想手动管理启用状态，可以在目标项目根目录执行这些命令：

```bash
tmp_dir="$(mktemp -d "${TMPDIR:-/tmp}/ai-context-kit.XXXXXX")" && git clone --depth 1 git@github.com:YunheJia/ai-context-kit.git "$tmp_dir" && npm exec --prefix "$tmp_dir" ai-context-kit -- enable . && rm -rf "$tmp_dir"

tmp_dir="$(mktemp -d "${TMPDIR:-/tmp}/ai-context-kit.XXXXXX")" && git clone --depth 1 git@github.com:YunheJia/ai-context-kit.git "$tmp_dir" && npm exec --prefix "$tmp_dir" ai-context-kit -- disable . && rm -rf "$tmp_dir"

tmp_dir="$(mktemp -d "${TMPDIR:-/tmp}/ai-context-kit.XXXXXX")" && git clone --depth 1 git@github.com:YunheJia/ai-context-kit.git "$tmp_dir" && npm exec --prefix "$tmp_dir" ai-context-kit -- status . && rm -rf "$tmp_dir"

tmp_dir="$(mktemp -d "${TMPDIR:-/tmp}/ai-context-kit.XXXXXX")" && git clone --depth 1 git@github.com:YunheJia/ai-context-kit.git "$tmp_dir" && npm exec --prefix "$tmp_dir" ai-context-kit -- uninstall . && rm -rf "$tmp_dir"
```

对应的 CLI 子命令如下：

- 启用：`enable`
- 停用：`disable`
- 卸载：`uninstall`
- 状态：`status`

命令语义：

- `enable`：重新启用已安装的低 token 规则和索引
- `disable`：临时停用低 token 规则和索引，但保留安装状态和备份
- `status`：查看当前项目是否已安装、当前是否启用
- `uninstall`：删除受管文件，并尽量恢复安装前备份

如果你已经把仓库下载到了本地，也可以直接执行：

```bash
npm exec --prefix ./ai-context-kit ai-context-kit -- install --token-optimize .
npm exec --prefix ./ai-context-kit ai-context-kit -- install --no-token-optimize .
npm exec --prefix ./ai-context-kit ai-context-kit -- enable .
npm exec --prefix ./ai-context-kit ai-context-kit -- disable .
npm exec --prefix ./ai-context-kit ai-context-kit -- uninstall .
npm exec --prefix ./ai-context-kit ai-context-kit -- status .
```

一个常见用法示例：

1. 想直接开启低 token 策略：执行 `install .`
2. 只想先把文件装进去，稍后再启用：执行 `install --no-token-optimize .`
3. 后续想打开策略：执行 `enable .`
4. 后续想临时关闭策略：执行 `disable .`
5. 想确认当前状态：执行 `status .`
6. 想彻底移除：执行 `uninstall .`

### AI 的默认工作流会变成：

1. 模块未知时，先读 `docs/ai-context/quick-index.md`
2. 模块已知时，直接读 `docs/ai-context/<module>/file-manifest.md`
3. 首轮只锁定 `3-5` 个文件
4. 默认只读局部片段，不全文展开大文件
5. 遇到协议、跨层、异步、测试解释不通等信号时，再受控扩容

### 安装后会同步什么

- `.cursor/rules/low-token-context-routing.mdc`
- `.cursor/rules/context-expansion-guardrails.mdc`
- `templates/docs/ai-context/` 下的全部文件，递归同步到目标仓库的 `docs/ai-context/`

当前默认会同步的文档包括：

- `docs/ai-context/README.md`
- `docs/ai-context/quick-index.md`
- `docs/ai-context/freechat/file-manifest.md`


### 更新源配置

在 `ai-context-kit/manifest.json` 里配置：

```json
{
  "name": "ai-context-kit",
  "version": "0.1.0",
  "update": {
    "enabled": true,
    "repo_url": "git@your-host:team/ai-context-kit.git",
    "branch": "main",
    "kit_path": "ai-context-kit"
  }
}
```

字段说明：

- `enabled`: 是否启用自动更新检测
- `repo_url`: Git 仓库地址；为空时会跳过更新检测
- `branch`: 检查哪个分支
- `kit_path`: `ai-context-kit` 在远端仓库中的相对路径
