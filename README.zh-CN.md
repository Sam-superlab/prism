# PRISM

[English](./README.md) | 简体中文

**Dating a paper. 今天的心动对象，可能在 arXiv。**

PRISM 是一个面向数学学习与学术研究的本地工作空间。在这里，你可以发现论文、读 PDF、写 Markdown 与 LaTeX 笔记、用间隔复习记住重要内容，再把摘录、证明尝试和结果连回研究问题。

毕竟，收藏夹里的论文不会自己读完。心动之后，还是要认真相处的。

当前版本 **0.3.10** 支持 Apple 芯片 Mac、Intel Mac 和 Windows x64，三个平台均支持应用内更新。

[下载 Apple 芯片版](https://github.com/Sam-superlab/prism/releases/download/v0.3.10/PRISM-macOS-arm64.zip) · [下载 Intel Mac 版](https://github.com/Sam-superlab/prism/releases/download/v0.3.10/PRISM-macOS-x64.zip) · [下载 Windows 版](https://github.com/Sam-superlab/prism/releases/download/v0.3.10/PRISM-Windows-x64.zip) · [更新说明](https://github.com/Sam-superlab/prism/releases/tag/v0.3.10) · [官网](https://sam-superlab.github.io/prism/)

## Dating a paper · 和论文约个会

打开 **Discover → For You**，逐篇看看今天与你研究方向匹配的论文。标题、作者、摘要和 **Why this paper** 推荐理由放在一起，先了解一下，再决定要不要继续。

| 按钮 | 这次约会怎么说 |
| --- | --- |
| **Interested** | 有点意思，让 PRISM 更了解你的研究兴趣。 |
| **Like** | 这篇对胃口，记进喜欢的论文里。 |
| **Save** | 先留下，之后到 Explore 继续读。 |
| **Not interested** | 方向不太合适，给推荐一个反馈。 |
| **Skip** | 今天先路过。论文不会因此伤心。 |

一轮看完，如果还有下一轮可看，就点 **Review more**。也可以直接 **Link to research**，把论文关联到正在推进的研究问题。

关注或减少某些关键词、调整 arXiv 订阅方向，都能帮助后续推荐；活跃项目以及关联的笔记和论文也会提供线索。Saved、Interested 和 Liked 里的论文可以整理进本地文件夹，回到 Research 时按标题或文件夹找到它们。

遇到对的那篇，就接着读、记、研究。

## 安装

### macOS

需要 **macOS 13.5 或更新版本**。不确定该下哪个？到 **苹果菜单 → 关于本机** 查看芯片或处理器。

1. Apple 芯片下载 `PRISM-macOS-arm64.zip`；Intel 下载 `PRISM-macOS-x64.zip`。
2. 解压，把 `PRISM.app` 移到 **应用程序**，然后打开。
3. 如果首次启动被 macOS 拦截，确认下载来源可信后，到 **系统设置 → 隐私与安全性** 查看是否提供 **仍要打开**。[Apple 的首次打开说明](https://support.apple.com/en-us/102445)

当前免费预览版使用临时签名（ad-hoc），尚未经过 Apple 公证。是否提供首次打开选项由 macOS 决定。

### Windows

需要 **Windows 10 或 11，64 位 x64**。

1. 下载 `PRISM-Windows-x64.zip`。
2. 将整个 ZIP 解压到准备长期保留的文件夹，再打开 `PRISM.exe`。
3. 当前预览版尚未签名。若出现 SmartScreen 提示，请先确认文件来自本仓库的 GitHub Release；组织管理的电脑可能限制运行未签名应用。

Windows 从 0.2.6 起支持应用内更新。如果还在使用 0.2.5，请关闭 PRISM，手动下载并解压当前版本一次，保留 AppData 数据目录。

选择 **File → Check for Updates… → Install and Restart** 即可安装更新。更新前先保存正在编辑的内容，并将所有解压出来的程序文件放在同一个、可写的独立文件夹内。PRISM 会验证更新信息的签名和下载文件，替换程序目录，保留 AppData 中的工作空间与界面设置；若新版本无法启动，会尝试恢复旧程序。

<details>
<summary>旧 Windows 版本提示程序目录有额外文件，怎么办？</summary>

如果使用过桌面伙伴后，**Check for Updates…** 提示目录存在额外文件，可先通过 Pip 的右键菜单隐藏它（如果正在显示）。在 PRISM 打开时，检查程序文件夹中的 `resources/desktop/web/apps/web/.next/server/route-cache`；若存在，将它移到程序目录外的临时位置，再检查更新。它只是生成的预览缓存，新版本改为在内存中保存。

也可以把最新 ZIP 解压到新文件夹，再打开其中的 `PRISM.exe`。它会继续使用原来的 `%APPDATA%\PRISM Desktop` 工作空间及界面设置，请保留这个数据目录。

</details>

## 第一次见面，让 Pip 带路

Pip 会帮你按名称选择学科和 arXiv 研究领域，再打开第一轮论文。引导支持英语、简体中文和日语。

Knowledge、Practice 和 Research 首次打开时各有一段简短引导。可以跳过，也可以从对应模块或 **Settings → Getting Started** 继续。到 **Browse all guides** 能找到 13 个使用指南，包括 Visual LaTeX、Markdown 与外观设置。

Dashboard 的入门清单会带你创建笔记、制作复习卡，再完成第一次复习。示例内容在点击 **Keep this example** 之前只作临时演示。

## Editors · 文字和公式，都有地方放

在侧边栏打开 **Editors**，选择 **LaTeX editor** 或 **Markdown editor**。

### LaTeX：Visual、Code 与 PDF

Visual 和 Code 编辑同一份 TeX 源码。Visual 支持标题、强调、公式等内容，点击公式即可在原位置编辑，并实时查看预览；普通文字中的 `%`、`$`、`&`、`_` 会安全处理，公式编辑和 Code 模式则保留原始 TeX。自定义命令保留源码表示，精确排版以编译后的 PDF 为准。

- **Ω 公式工具栏**：搜索符号、插入公式模板，或用矩阵工具搭好结构。
- **快捷键**：点击键盘图标查看格式、查找替换、数学输入等操作。Mac 用 **Control+M / Control+Shift+M** 插入数学内容，用 **Command+S** 保存独立文档；Windows 使用对应的 Control 快捷键。
- **关闭时自己决定**：可以保存并关闭、不保存、保留恢复副本后关闭，或继续编辑。**Don’t Save** 只丢弃这个窗口尚未保存的草稿，不影响已保存的文档和其他恢复副本。

**Mac 本地编译需要另行安装 TeX Live 或 MacTeX，并提供 pdfLaTeX 或 XeLaTeX。** Windows 当前支持本地编辑及 TeX/BibTeX 导出，未随应用附带编译器；具体状态可在编辑器内查看。

### Markdown：少按一下，也挺好

支持 Markdown 与 LaTeX 数学内容。输入 `$` 时会自动配对，光标留在中间；选中文字后，也可以直接包上定界符。

输入 `[[` 或点击链接图标，可以选择 Knowledge 笔记、Research 记录、PDF 页码或批注。目标处的 **Backlinks** 会显示哪些内容引用了它。

## Study Workspace · 把脑内连线搬到桌上

从侧边栏或 PDF 工具栏里的紧凑按钮打开 **Study Workspace**，在 PDF 旁移动、整理和连接笔记与摘录。加入选中的原文时，会保留原页和批注链接，想到哪里，也找得回出处。

LaTeX 项目与学习画布保存在本地，更新应用时保留。LaTeX 源码可单独导出。旧版数据导出格式覆盖 Knowledge 与文献，不包含独立学习画布；需要使用这种导出格式时，请先把画布笔记存入 Knowledge。

## Knowledge、复习与研究计划

读过，不一定记得。PRISM 帮你把“我好像看过”推进到“我能讲出来”。

- **Knowledge**：按学科、章节整理 Markdown 与 LaTeX 笔记，关联练习、论文原页、批注和研究记录。
- **复习卡**：手动制作定义、命题、假设或证明卡；从笔记直接进入对应到期卡片的复习。
- **Proof Recall**：将卡片类型设为 **Proof**，加入有顺序的提示；复习时标记卡住的步骤，留在复习历史里。
- **考前多轮复习**：打开 **Dashboard → Exam review plan**，按每日时间预算安排考前多轮 FSRS 复习。实际评分会刷新后续计划，保留固定日期和已完成记录；未来轮次是安排估计，不会提前计成真实复习记录。
- **每周研究复盘**：Dashboard 或 Research 里的 **Weekly research review** 提供本地周五复盘、原记录链接与下一步建议。建议任务仍需你确认后才会创建。
- **Dashboard**：查看今日计划、可用时间与最近七天的复习活动。
- **Workspace Graph**：从侧边栏查看笔记、项目、研究记录和论文之间的关联；Knowledge 与 Research 也有各自的局部关系图。

项目可以添加 References，并在编辑器中插入引用。已有 Zotero 文献库可以通过 **Library → Import bibliography** 导入 Zotero RDF 导出文件。

## Library 与 PDF Reader · 收藏之后，真的读一下

**Library** 支持整理文献集合，将列表、详情和附件并排查看。点击 **Title / Authors / Year** 排序，拖动分隔条调整宽度，或隐藏详情面板；布局选择会在本机记住。

从侧边栏打开 **PDF Reader** 继续阅读已保存的 arXiv 论文，也可以从 **Discover → Saved** 打开。论文按需缓存；在 **Settings → Saved paper PDFs** 调整或清理缓存、管理离线副本。

选择已保存的高亮或页码笔记，点击 **Create Knowledge note**，新笔记会链接到具体论文版本、页码和批注。arXiv 批注保存在创建它的设备上；其他设备仍可打开链接中的论文版本和页码，这不代表批注会自动跨设备同步。

## 留点自己的风格

在 **Settings → Appearance** 里选择 **Prism、Linen、Grove、Slate、Dusk** 配色，搭配浅色、深色或跟随系统。强调色、字体、减少动画与对比度设置也可以继续调整。

标签栏的加号可以打开新页面；Mac 可用 Command 点击，Windows 可用 Control 点击。工具栏支持横向、纵向标签切换，标签及其顺序会保存在本机。

## 更新与本地数据

Mac 在 **PRISM → Check for Updates…** 检查更新，Sparkle 会验证更新源和下载文件的签名。Windows 在 **File → Check for Updates…** 检查更新。

从 0.2.16 起，Mac 与 Windows 运行时每小时检查一次更新；关闭期间错过检查，下次打开会补上。安装仍需确认。

工作空间与程序分开存放。同一台电脑上替换或更新应用时，原来的笔记、附件、批注、关联、复习历史和设置会保留；外观设置保存在应用的本地浏览器配置中。

- **Mac**：`~/Library/Application Support/PRISM Desktop`
- **Windows**：`%APPDATA%\PRISM Desktop`

这个公开仓库包含下载网站、更新源和发布校验工具。安装包从空白工作空间开始，不包含开发者的个人笔记、数据库、导出文件或 API 密钥。

**当前桌面发布版不包含云同步、托管账户、正式支付或云端 AI 功能。** 论文发现与下载需要联网；个人工作空间默认保存在本机。
