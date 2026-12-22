# 兰台架构前端规范

兰台面向有层次的静态知识库。站点提供栏目树、正文和样式。构建器根据栏目顺序生成导航和路径，浏览器按 URL 恢复选中的内容。

## 复制到新知识库

将整个 `lantai/` 复制到网站目录。构建器以自身的上级目录为站点根目录，可以从任意工作目录调用。需要 Python 3.9 或更新版本，依赖见 [requirements.txt](requirements.txt)。

在 `lantai/` 旁创建 `site.json`，例如：

```json
{
  "brand": "光影",
  "sections": [
    {"label": "摄影", "page": "camera", "article": "intro", "title": "曝光入门"}
  ],
  "pages": {"camera": {}}
}
```

创建 `content/camera/intro.html`，写入下方「正文与链接」的 HTML 示例。运行构建命令后打开 `index.html`。站点自定义样式、脚本和图片放在 `assets/` 中，配置和正文使用相对生成页的路径，例如 `assets/css/theme.css`。升级时可整体替换 `lantai/`。

## 栏目与正文

- 配置中的 `sections` 是根节点下的有序栏目。有子专题的四级节点须提供唯一的 `id`。一个节点可有 `label`、`children`、`article`、`title` 和 `page`。正文名默认用作栏目名，需要短标签时指定 `label`。二级栏目可用 `compact_label` 设置窄屏页眉的显示文字。
- `page` 是输出文件名（省略扩展名），子项可以继承。正文标识 `article` 同时用于查找源文件和生成稳定锚点。位置或标题改变时保留标识。跨页移动时先保留旧地址的兼容入口。
- 只有正文的栏目直接打开正文。只有子栏目的节点沿顺序进入第一篇正文。两者兼有时，构建器将本栏正文放在首个「综述」入口，名称由 `overview` 配置。第五级直接承载正文。
- 同一个二级栏目可以包含多个 HTML 文件。共用侧栏由同一棵树生成。同一专题栏下的正文放在同一文件。独立的二级栏目使用各自的文件。
- 顶层第一个栏目决定站点入口。空栏目、超深路径、重复页面 ID、无效站内 HTML 链接和跨正文的目录目标会阻止构建。

## 导航与编号

| 内容层级 | 展示位置 | 编号 |
| --- | --- | --- |
| 一级 | 页眉主导航 | 只显示名称 |
| 二级 | 页眉第二行 | 只显示名称 |
| 三级 | 左侧章节或可展开分组 | 每个二级栏目下从 1 开始 |
| 四级 | 对应分组内的子项 | 1.1、1.2、2.1 等 |
| 五级 | 正文上方当前组的专题选项 | 只显示名称 |

左侧最多两段数字，末尾无点。独立正文与分组同序计数。收起分组、点击专题均保持编号。省略空导航，正文可占用空出的侧栏宽度。正文页首依次展示父级文字路径、一个主标题和可选摘要。正文小节和本页目录使用标题文字。

## 正文与链接

每篇正文存放在 `content/<page>/<article>.html`。这是一个 Jinja HTML 片段。需要目录的小节标上 `data-toc` 并给出唯一 ID，目录从小节标题生成。

```html
{% set summary %}<p>在高反差场景里选择测光区域。</p>{% endset %}
<section id="metering-area" class="lesson-section" data-toc>
  <h2>测光区域</h2>
  <p>取景时先选定希望保留细节的区域。</p>
</section>
```

宽屏目录在右侧，窄屏在正文下方。全文显示一篇正文和它的目录。页面标题、展开分组、当前栏目和专题随直链、前进、后退同步更新，当前项带有 `aria-current`。同组切换保持专题栏位置和键盘焦点。定位小节时滚动到目标，避开固定页眉。正文内的快速跳转链接只负责定位。

## 构建与验证

在站点根目录（含 site.json）执行以下命令。生成器先在内存中校验整站，再写入静态文件。样式与脚本的内容摘要用作缓存版本。

```sh
python3 -m pip install -r lantai/requirements.txt
python3 lantai/build.py
python3 lantai/build.py --check
python3 -B -m unittest discover -s lantai/tests
```

- [通用生成器](build.py)和[页面模板](templates/page.html)负责栏目、导航、页首和目录。修改模板或资源后重新生成。使用 `--output public` 可将页面、框架静态资源与站点 assets 导出到单独目录。使用 `--output public --check` 校验该目录。
- [导航脚本](static/lantai.js)和[基础样式](static/lantai.css)供各领域复用。站点级样式通过 `styles` 添加，页面级脚本和样式通过 `pages` 配置。额外 JSON 数据由 `data` 按名称注入模板，路径相对 `content/`。
- 页面可用 `pages.<page>.article_template` 指定共享正文模板。模板通过 `article.article` 读取当前正文标识，也可用 `content_element("page/article#id")` 读取其他普通正文模板中的指定元素。
- 多个页面可通过 `pages.<page>.bundle` 引用 `asset_bundles` 中同一组样式和脚本。共用资源先于页面自己的资源加载，列表内的重复资源只加载一次。
- 站点可用 `masthead_actions` 指定页眉操作区的模板，模板路径相对 `content/`。`head_scripts` 用于需要在正文解析之前执行的站点脚本。
- [摄影手册测试](tests/test_lantai.py)覆盖混合栏目、五级专题、重排和超深路径及独立目录导出。

## 课程站点配置

在 `site.json` 顶层可设置 `"homepage": "overview"` 和 `"numbering": "hierarchical"`。

- `homepage` 指向一个独立一级正文的 `page` 值。该页仍从 `content/overview/<article>.html` 读取，直接输出为 `index.html`。首页模板可遍历 `site.sections`，使用各节点的 `href` 生成课程图。省略配置时保留跳转首页。
- `numbering` 默认为 `local`，按二级栏目重置侧栏编号。`hierarchical` 按栏目顺序从一级逐层编号，独立首页不占序号，每组首项名称与 `overview` 匹配时从 0 开始。侧栏显示完整编号，正文路径显示到当前层级，顶部导航与专题选项只显示名称。`none` 隐藏编号。

- 设置 `"number_headings": true` 可在正文小节和页内目录显示层级编号。每篇正文的小节从 `1` 开始，子小节延续正文内部的层级。页首标题直接显示文章名。

站点脚本可在顶层监听正文切换。首次通知在 DOMContentLoaded 时发出，之后仅在当前文档内切换到另一篇正文时发出。小节定位不会重复触发。跨页加载时新文档的 `previousLesson` 为 `null`。

```js
document.addEventListener("lantai:lessonchange", ({ detail }) => {
  const { lesson, previousLesson } = detail;
  previousLesson?.querySelectorAll("video").forEach(video => video.pause());
  console.log(lesson.id);
});
```
