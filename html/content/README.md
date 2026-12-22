# 观解内容维护

[兰台通用规范](../lantai/README.md)规定页面架构。本目录维护观解的正文和题卡。生成页面与部署说明见[网站维护](../README.md)。

## 修改栏目与正文

1. 在 [site.json](../site.json) 调整栏目顺序、标题和页面资源。Method 下依次为 DS、TS、2-pointers、Recursive。默认进入 DS 的哈希概念。Recursive 默认打开分治。TS 的回溯综述和互动教程由同一份目录生成。
2. 在对应页面的子目录维护正文。示例见[岛屿图](ts/bfs-grid.html)和[左右指针](2-pointers/left-right.html)。算法演示保留自己的数据、图形和交互脚本。
3. 在 html 目录运行 `python3 lantai/build.py`，再运行 `python3 lantai/build.py --check`。浏览器预览使用现有的 html 路径。

正文标题从 `h2` 开始，子小节使用比父标题低一级的标题。构建时根据正文结构生成编号，页内目录沿用正文编号。题卡标题和卡内小标题保留原题名或标签。图表和演示的名称使用图注、标签或控件文字。Python 和 Java 各有一组基础代码标题时，两组标题使用相同的层级顺序。

练习小节使用 `data-no-heading-number`，小节内的标题和目录项均以原文显示。LeetCode 题单也保留原有标题。

## 代码题卡

Problem 的分类正文在 [problem-types.json](problem-types.json) 中编辑。分类页面共用 [section.html](problem-type/section.html)。例题按题目键读取统一题库，已有题卡在 `cards` 中登记一次，格式为 `页面/专题#题卡锚点`。在原卡上用 `data-problem-part` 标记供分类页读取的内容。`example` 和 `idea` 标在对应段落上，`demo` 标在演示的 `figure` 上，`complete-code` 和 `core-code` 标在对应的 `pre` 上。分类页优先使用完整代码，缺少演示时使用题型页的流程图。修改原卡后重新构建即可同步更新引用处。

Problem 独有题卡的题意、示例、推理和评述都在 [problem-cards.json](problem-cards.json) 中按题目键登记。对应的 Python 与 Java 实现在 [solutions](problem-type/solutions/) 中维护。跨分类引用同一题时，共用正文和代码，并从分类数据读取当地的解题提示。题卡主体直接显示，完整代码可单独展开。

Problem 会直接嵌入已有的 Method 图形演示及其交互。其余题目的静态示意图在 [problem-flows.json](problem-flows.json) 中按题目键登记，布局使用宽 360 的 SVG 坐标。节点记录中心坐标、尺寸、标签、用途和形状，连线记录起终点、用途及是否带箭头。同一道题跨分类时共用图稿。

题名与题源统一登记在 [problems.json](problems.json)。英文短名写入 en，中文短名写入 zh。原题提供 number 和 LeetCode 路径末段 slug。同一题出现在不同文章时复用题目键，每个实例使用独立锚点。自拟变体可省略题源，参考相近题目时设置 related=true。

每张卡的「完整题目」默认折叠，从 [problem-statements.json](problem-statements.json) 按题目键读取题意、输出、约束和示例。新增题卡时一并登记题面。规则完全相同的变体可用 `same_as` 指向已有题目键。

[题卡模板](problem.html)提供卡头、示例详情、代码折叠和评述。[题卡样式](../assets/css/problem-card.css)统一字号、颜色、间距和换行。题名放在卡内，题号显示在题源链接中。卡直接作为正文小节时使用 level=2，隶属已有二级小节时使用默认的三级标题。需要把题卡列在正文的例题快捷入口时使用 toc=true。

双语言代码用同一个 `<pre data-code-pair>` 包住两个 [`code_variant`](code.html)。普通代码用 `literal=true` 和 Jinja 的 `raw` 块直接写源码，组件负责 HTML 转义，Java 的双花括号也可原样保留。带同步高亮的演示保留步骤标签，用默认模式传入已经转义的 HTML。需要连同标题和说明切换时，把 `data-code-pair` 标在共同容器上，为两个直接子元素分别设置 `data-code-language`。单语言代码继续使用普通 `pre`，切换语言时仍会显示。Java 方法默认放在类内，集合和工具类可从 `java.util` 导入，题目提供的节点类型沿用其定义。

```html
{% from "problem.html" import problem, solution, review %}
{% from "code.html" import code_variant %}
{% call problem('1', 'intro-two-sum', toc=true) %}
  <p>找出和为目标值的两个不同下标。</p>
  <p class="problem-example" data-problem-part="example">[2, 7, 11] 的目标值为 9，返回 [0, 1]。</p>
  <h4>核心思路</h4>
  <p class="problem-callout" data-problem-part="idea">先查找互补值，再登记当前下标。</p>
  {% call solution() %}
  <pre data-code-pair data-problem-part="complete-code">{% call code_variant("python", literal=true) %}{% raw %}def two_sum(nums, target):
    seen = {}
    for i, value in enumerate(nums):
        if target - value in seen:
            return [seen[target - value], i]
        seen[value] = i{% endraw %}{% endcall %}{% call code_variant("java", literal=true) %}{% raw %}int[] twoSum(int[] nums, int target) {
    Map<Integer, Integer> seen = new HashMap<>();
    for (int i = 0; i < nums.length; i++) {
        Integer previous = seen.get(target - nums[i]);
        if (previous != null) return new int[] {previous, i};
        seen.put(nums[i], i);
    }
    return new int[0];
}{% endraw %}{% endcall %}</pre>
  {% endcall %}
  {% call review() %}<p>先查后写可避免重复使用同一位置。平均时间和额外空间都是 O(n)。</p>{% endcall %}
{% endcall %}
```

演示专用的长示例可用 example() 折叠为「讲解示例」。按需在核心思路下说明推理，插入静态图或带文字说明的演示，再给出核心代码、完整实现、复杂度与易错点。多解法可共用题意与示例，在卡内加入多组解法或选项。卡内选项只更新本卡。完整代码保留原始缩进。

## 算法示意图

题卡的视觉风格、动画节奏和代码衔接见[算法题目卡设计规范](算法题目卡设计规范.md)。
