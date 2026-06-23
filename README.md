# PaperGrid Publisher

一个用于 Obsidian 的 PaperGrid 发布插件。它可以把当前 Markdown 笔记通过 PaperGrid 的插件 API 创建、更新、同步或删除为博客文章，并把远端文章 ID 写回笔记属性，方便后续继续维护同一篇文章。

## 功能特性

- 从 Obsidian 一键创建 PaperGrid 博客文章
- 根据笔记属性更新已关联的博客文章
- 同步命令自动判断创建或更新
- 支持草稿、已发布、已归档三种文章状态
- 支持摘要、封面 URL、语言、分类、标签、加密和文章密码
- 支持中文和英文笔记属性，插件界面可切换中文或英文
- 分类和标签可直接填写名称，插件会自动匹配 PaperGrid 已有数据，不存在时自动创建
- 支持手动填写发布时间，也可在同步时自动使用当前时间
- 删除远端文章时不会删除 Obsidian 笔记

## 兼容要求

- Obsidian `1.5.0` 或更高版本
- PaperGrid 需要启用插件文章 API
- PaperGrid 原作者仓库：[xywml/PaperGrid](https://github.com/xywml/PaperGrid)
- 支持本插件完整功能的改版仓库：[yzfh-ty/PaperGrid](https://github.com/yzfh-ty/PaperGrid)
- 如果要使用分类、标签名称自动匹配或自动创建，PaperGrid 后端需要包含以下接口：
  - `GET /api/plugin/categories`
  - `POST /api/plugin/categories`
  - `GET /api/plugin/tags`
  - `POST /api/plugin/tags`

注意：原版 PaperGrid 不一定包含本插件需要的文章发布时间、分类和标签插件接口。建议使用改版后的 [yzfh-ty/PaperGrid](https://github.com/yzfh-ty/PaperGrid)，否则部分功能可能不可用。

## 安装

直接把仓库拉取到 Obsidian 仓库的插件目录：

```powershell
cd "D:\path\to\your\vault\.obsidian\plugins"
git clone https://github.com/your-name/obsidian-papergrid-publisher.git papergrid-publisher
```

目录结构应类似：

```text
你的仓库/.obsidian/plugins/papergrid-publisher
```

并确保其中包含这些文件：

```text
main.js
manifest.json
styles.css
README.md
```

然后打开 Obsidian 设置，进入“第三方插件”，启用 `PaperGrid Publisher`。

如果你是从 GitHub Releases 下载压缩包，也可以把压缩包解压到同一个目录。

### 使用安装脚本

Windows 下可以在插件目录执行：

```powershell
.\install.ps1 -VaultPath "D:\path\to\your\vault"
```

## PaperGrid 接口密钥

进入 PaperGrid 管理后台，打开“接口密钥”，创建一个用于 Obsidian 的 API 密钥。

按需勾选权限：

| 操作 | 需要权限 |
| --- | --- |
| 读取文章或测试连接 | `POST_READ` |
| 创建文章 | `POST_CREATE` |
| 更新文章 | `POST_UPDATE` |
| 删除文章 | `POST_DELETE` |
| 自动创建分类或标签 | `POST_CREATE` |

密钥生成后只会显示一次，请及时保存。

## 插件设置

在 Obsidian 设置中打开 `PaperGrid Publisher`，填写：

| 设置项 | 说明 |
| --- | --- |
| 界面语言 | 控制设置页、命令面板名称，以及新写入的笔记属性语言 |
| 博客地址 | PaperGrid 站点根地址，例如 `http://localhost:6066` |
| API 密钥 | 在 PaperGrid 管理后台生成的 `eak_xxxxx` |
| 认证方式 | 支持 `x-api-key` 和 `Authorization Bearer` |
| 默认发布状态 | 笔记属性没有写状态时使用 |
| 同步时更新发布时间 | 开启后，同步命令会把文章设为已发布，并使用当前时间作为发布时间 |
| 默认语言 | 笔记属性没有写语言时使用 |

## 命令

在 Obsidian 命令面板中可以使用：

| 命令 | 作用 |
| --- | --- |
| 创建 PaperGrid 博客文章 | 创建一篇新的远端文章，并写回博客文章 ID |
| 更新 PaperGrid 博客文章 | 更新当前笔记已关联的远端文章 |
| 同步当前笔记到 PaperGrid | 有博客文章 ID 时更新，没有时创建 |
| 删除关联的 PaperGrid 博客文章 | 删除远端文章，并清除本地关联字段 |
| 复制博客文章ID | 复制当前笔记关联的远端文章 ID |
| 编辑 PaperGrid 笔记属性 | 用表单编辑摘要、封面、分类和标签 |
| 初始化 PaperGrid 笔记属性 | 给当前笔记补充常用的 PaperGrid 属性 |

如果切换界面语言后命令面板里的名称没有立即变化，请重载插件。

## 笔记属性示例

中文界面默认写入中文属性：

```yaml
---
标题: 文章标题
摘要: 这里写文章摘要
封面URL: https://example.com/cover.png
状态: DRAFT
语言: zh
分类: 内网穿透
标签:
  - NFC
  - Frp
创建时间: 2026-06-22 16:10:30
发布时间: 2026-06-22 17:22:09
是否加密: false
文章密码: ""
博客文章ID: cmqp0b86x001imu01uwl3tr7g
---
```

英文属性也可以正常读取：

```yaml
---
title: Post title
excerpt: Post excerpt
coverImage: https://example.com/cover.png
status: DRAFT
locale: zh
category: 内网穿透
tags:
  - NFC
  - Frp
createdAt: 2026-06-22 16:10:30
publishedAt: 2026-06-22 17:22:09
isProtected: false
password: ""
papergridId: cmqp0b86x001imu01uwl3tr7g
---
```

正文会自动去掉 YAML frontmatter，只把 Markdown 正文作为文章内容发送给 PaperGrid。

## 字段说明

| 中文字段 | 英文字段 | 说明 |
| --- | --- | --- |
| 标题 | `title` | 文章标题 |
| 摘要 | `excerpt`、`description`、`summary` | 文章摘要 |
| 封面URL | `coverImage`、`cover`、`image` | 文章封面地址 |
| 状态 | `status` | `DRAFT`、`PUBLISHED`、`ARCHIVED` |
| 语言 | `locale`、`lang` | 例如 `zh`、`en` |
| 分类 | `category` | 可直接填写分类名称 |
| 标签 | `tags`、`papergridTags`、`tagIds` | 可填写数组或逗号分隔文本 |
| 创建时间 | `createdAt`、`date` | 文章创建时间 |
| 发布时间 | `publishedAt` | 文章发布时间 |
| 是否加密 | `isProtected` | 是否启用文章密码 |
| 文章密码 | `password` | 加密文章的访问密码 |
| 博客文章ID | `papergridId`、`papergrid_id` | PaperGrid 远端文章 ID |

时间建议使用更容易阅读的格式：

```text
2026-06-22 17:22:09
```

插件也兼容 ISO 时间格式。

## 发布逻辑

- 笔记属性优先级高于插件设置。
- 如果笔记属性没有写 `状态`，才会使用设置页里的默认发布状态。
- 如果笔记属性没有写 `语言`，才会使用设置页里的默认语言。
- `创建 PaperGrid 博客文章` 总是新建远端文章。
- `更新 PaperGrid 博客文章` 需要当前笔记已有博客文章 ID。
- `同步当前笔记到 PaperGrid` 会根据博客文章 ID 自动创建或更新。
- 开启“同步时更新发布时间”后，同步命令会强制发送 `PUBLISHED` 和当前时间，并写回笔记属性。
- 未开启“同步时更新发布时间”时，如果笔记属性里有发布时间，插件会把它发送给 PaperGrid；如果没有，则由 PaperGrid 自己处理发布时间。

## 分类和标签

分类和标签可以直接填写名称：

```yaml
分类: 内网穿透
标签:
  - NFC
  - Frp
```

发布前插件会先读取 PaperGrid 已有分类和标签：

- 名称已存在：直接使用已有 ID
- 名称不存在：调用接口自动创建
- 创建失败：本次发布会提示错误

因此，如果你希望插件自动创建分类或标签，API 密钥需要有 `POST_CREATE` 权限。

## 常见问题

### 提示“文章不存在”

通常是笔记里的博客文章 ID 指向了一篇已经被删除或不存在的远端文章。

处理方式：

1. 如果要创建新文章，删除笔记属性里的 `博客文章ID` 或 `papergridId`，然后执行“同步当前笔记到 PaperGrid”。
2. 如果远端文章仍存在，确认笔记属性里的 ID 是否正确。

### 笔记属性写了 DRAFT，但发布后变成已发布

检查是否开启了“同步时更新发布时间”。开启后，同步命令会把文章设为已发布，并使用当前时间更新发布时间。

### 分类或标签创建失败

确认 PaperGrid 后端包含插件分类和标签接口，并且 API 密钥拥有 `POST_READ` 和 `POST_CREATE` 权限。

### 命令面板语言没有变化

切换界面语言后，重载插件或重启 Obsidian。

## 开发

本插件当前没有构建步骤，核心文件是：

```text
main.js
manifest.json
styles.css
README.md
```

检查语法：

```powershell
npm run check
```

打包发布文件：

```powershell
.\build-package.ps1
```

生成的压缩包会输出到：

```text
dist/papergrid-publisher-0.2.2.zip
```

## 许可证

MIT
