# 观解站点

观解把常见的 LeetCode 解题方法做成可阅读、可操作、可回看的专题。每个专题围绕一个具体问题展开，例如哈希表里要记什么、BFS 何时将节点入队、回溯返回上一层时要恢复哪些状态。读者可以结合图解、题卡与 Python 或 Java 实现，观察方法在不同题目里如何应用。[在线阅读观解](https://apollo1840.github.io/leetCoding/)

## 阅读方式

在任意正文页点击右上角的「设置」，可选 Python（默认）或 Java。设置适用于方法、题型、题卡和演示中的代码，并在本浏览器的后续访问中保留。

顶部的 Method 按解法组织 DS、TS、2-pointers 和 Recursive 四个栏目，Problem 按任务目标组织 Find/Search、Judge、Count 和 Transform。进入栏目后，左侧章节和正文上方的专题栏用于切换主题，页内目录可以定位到当前正文的小节。专题和小节都有可分享的链接。

可以先从 [DFS 回溯互动教程](https://apollo1840.github.io/leetCoding/html/dfs-backtracking.html#backtracking-tutorial) 体验站点的讲解方式。逐步播放电话号码字母组合的例子，观察决策树、当前路径、已收集结果和同步代码。走到 `ad` 后撤销选择 `d`，保留 `a`，就能继续尝试 `ae`。也可以直接从[哈希计数](https://apollo1840.github.io/leetCoding/html/ds.html#hash-counter)或[零钱兑换](https://apollo1840.github.io/leetCoding/html/recursive.html#coins-change)等专题开始。

## 站点如何组织

观解提供算法内容、栏目配置和演示资源。通用静态站点构建器「兰台」读取这些文件，用 Jinja 模板生成页面、导航和目录，浏览器脚本负责专题切换与 URL 定位。仓库根目录的 `index.html` 跳转到 `html/index.html`，站点入口由栏目配置生成。

| 路径 | 维护内容 |
| --- | --- |
| [`site.json`](site.json) | 栏目层次、顺序、正文标题、页面及其使用的资源 |
| [`content/`](content/README.md) | 专题正文，按 `content/<page>/<article>.html` 存放 Jinja 片段 |
| [`content/problems.json`](content/problems.json) 和 [`content/problem.html`](content/problem.html) | 题目元数据和可复用的题卡模板 |
| [`content/problem-types.json`](content/problem-types.json) | Problem 的分类正文、例题提示和已有题卡引用 |
| [`assets/`](assets/) | 站点专用的 CSS、JavaScript 和图示，分别存放在 `css/`、`js/` 和 `figures/` |
| [`lantai/`](lantai/README.md) | 通用构建器、页面模板、导航和基础样式，以及构建测试 |
| [`tests/navigation.html`](tests/navigation.html) | 观解的浏览器检查，覆盖正文、目录、题卡和三种屏幕宽度 |
| 本目录顶层的 `*.html` | 构建生成的入口页和栏目页 |

## 本地预览

在仓库根目录启动 HTTP 服务即可预览已提交的页面。

```sh
python3 -m http.server 8766 --bind 127.0.0.1
```

打开[本地站点](http://127.0.0.1:8766/)。修改源码后重新构建并刷新页面。

## 更新内容与验证

1. 编辑专题正文。新增专题或调整顺序时，同步更新 `site.json`。新增题卡时，先在题库登记题目，再按模板填入题意、样例与解法。[正文和题卡写法](content/README.md)
2. 在正文或配置中引用站点资源时，以生成页所在目录为基准，例如 `assets/figures/jump-game/reachable.svg`。已有的文章标识和小节锚点也是分享链接的一部分，修改标题时保留这些标识。
3. 使用 Python 3.9 或更新版本，从仓库根目录构建并检查。将源码和重新生成的顶层 HTML 一起提交。

```sh
python3 -m pip install -r html/lantai/requirements.txt
python3 html/lantai/build.py
python3 html/lantai/build.py --check
python3 -B -m unittest discover -s html/lantai/tests
```

更新导航、题卡或互动脚本后，可在 HTTP 服务运行时打开[本地浏览器检查](http://127.0.0.1:8766/html/tests/navigation.html)查看结果。

## 发布与复用

相关文件推送到 `main` 后，GitHub Actions 检查生成页和兰台单元测试，再用 Chrome 运行导航检查。通过后，流程将站点导出到 `_site/html/`，并复制仓库根入口和 Markdown 笔记到发布包，保留原有访问路径。[GitHub Pages 发布流程](../.github/workflows/pages.yml)

要把同一套栏目、导航和目录机制用于其他知识库，可复制整个 `lantai/`，再提供新站点自己的 `site.json`、正文和资源。[兰台配置与复用说明](lantai/README.md)
