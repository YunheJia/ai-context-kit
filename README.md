# AI Context Kit

> 一个可分发的低 token 上下文治理包，用来把 Cursor 规则和 AI 索引文档安装到目标仓库。

## 这是什么

这个目录把当前仓库已经验证过的两类内容打包到了一起：

1. `.cursor/rules/` 下的规则文件
2. `docs/ai-context/` 下的索引和模块 manifest

安装后，Cursor/Agent 会直接从目标仓库读取这些规则和文档。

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

## 怎么给别人用

### 方式 1：把这个目录放进目标仓库

如果这个目录就在目标仓库里，进入仓库根目录后执行：

```bash
bash ai-context-kit/install.sh .
```

如果你想跳过自动更新检查，执行：

```bash
bash ai-context-kit/install.sh --skip-update .
```

### 方式 2：把这个目录单独上传到远端

如果你把 `ai-context-kit/` 单独传到一个远端位置，别人拉下来后执行：

```bash
bash /path/to/ai-context-kit/install.sh /path/to/target-repo
```

## 安装后会发生什么

脚本会把模板复制到目标仓库：

- `.cursor/rules/low-token-context-routing.mdc`
- `.cursor/rules/context-expansion-guardrails.mdc`
- `templates/docs/ai-context/` 下的全部文件，会递归同步到目标仓库的 `docs/ai-context/`

例如当前会同步：

- `docs/ai-context/README.md`
- `docs/ai-context/quick-index.md`
- `docs/ai-context/freechat/file-manifest.md`

如果目标文件已经存在，会先备份到同目录下的 `.bak.<timestamp>` 文件。

这意味着后续如果你在 `templates/docs/ai-context/` 下新增更多模块文档，安装脚本不需要再修改，也会一起同步。

## 自动更新

`install.sh` 默认会在每次运行时检查远端版本。

如果 `manifest.json` 里配置了可用的 Git 更新源，脚本会：

1. 读取 `manifest.json`
2. 使用 `git ls-remote` 检查远端分支最新 commit
3. 如果发现新版本，先拉取远端最新 `ai-context-kit`
4. 直接使用远端最新版的 `install.sh` 执行安装
5. 安装成功后，把最新 hash 记录到 `.update-meta`

如果你临时不想联网检查，可以使用：

```bash
bash ai-context-kit/install.sh --skip-update /path/to/target-repo
```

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

如果你现在还没有远端仓库，可以先把 `repo_url` 留空，安装脚本会跳过更新检查，继续使用本地模板安装。

## 重要说明

只把这个文件夹上传到远端，还不等于“别人自动就能用”。

原因是 Cursor 真正会读取的是**目标仓库内部**的：

- `.cursor/rules/`
- `docs/ai-context/`

所以需要多一步“安装”或“复制”动作，把模板落到目标仓库里。

换句话说：

- 只上传目录：别人还不能直接用
- 上传目录 + 在目标仓库执行 `install.sh`：别人就能用了

## 适用范围

当前模板是围绕这个仓库里的 `freechat` 模块整理的，适合：

- 当前仓库内部复用
- 同类结构仓库做二次改造

如果目标仓库不是这个项目，建议安装后至少调整：

- `docs/ai-context/quick-index.md`
- 各模块 `file-manifest.md`
- 规则中提到的大文件约束路径

## 后续可扩展

如果后面你要把它做成真正的 CLI，可以继续在这个目录基础上扩展：

- 增加 `mode` 配置和切换脚本
- 增加 `scan` 自动生成 manifest
- 增加 `update` 同步模板版本
