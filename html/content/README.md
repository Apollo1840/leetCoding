# 观解内容维护

[兰台通用规范](../lantai/README.md)规定页面架构。本目录维护观解的正文和题卡。生成页面与部署说明见[网站维护](../README.md)。

## 修改栏目与正文

1. 在 [site.json](../site.json) 调整栏目顺序、标题和页面资源。Method 下依次为 DS、TS、2-pointers、Recursive。默认进入 DS 的哈希概念。Recursive 默认打开分治。TS 的回溯综述和互动教程由同一份目录生成。
2. 在对应页面的子目录维护正文。示例见[岛屿图](ts/bfs-grid.html)和[左右指针](2-pointers/left-right.html)。算法演示保留自己的数据、图形和交互脚本。
3. 在 html 目录运行 `python3 lantai/build.py`，再运行 `python3 lantai/build.py --check`。浏览器预览使用现有的 html 路径。

## 代码题卡

Problem 的分类正文在 [problem-types.json](problem-types.json) 中编辑。分类页面共用 [section.html](problem-type/section.html)。例题按题目键读取统一题库，已有题卡在 `cards` 中登记一次，格式为 `页面/专题#题卡锚点`。构建时从原卡读取示例、核心思路和成对的语言代码。修改原卡后重新构建即可同步更新引用处。

题名与题源统一登记在 [problems.json](problems.json)。英文短名写入 en，中文短名写入 zh。原题提供 number 和 LeetCode 路径末段 slug。同一题出现在不同文章时复用题目键，每个实例使用独立锚点。自拟变体可省略题源，参考相近题目时设置 related=true。

[题卡模板](problem.html)提供卡头、示例详情、代码折叠和评述。[题卡样式](../assets/css/problem-card.css)统一字号、颜色、间距和换行。题名放在卡内，题号显示在题源链接中。卡直接作为正文小节时使用 level=2，隶属已有二级小节时使用默认的三级标题。需要将题卡单列在目录中时使用 toc=true。

一个代码块用同一个 `pre` 包住 Python 和 Java 两个 `code`，分别标记 `data-code-language="python"` 和 `data-code-language="java"`。两个标签紧邻可避免 `pre` 中额外的空行。Java 方法默认放在类内，集合和工具类可从 `java.util` 导入，题目提供的节点类型沿用其定义。互动代码的两个版本使用相同的步骤标记。

```html
{% from "problem.html" import problem, solution, review %}
{% call problem('1', 'intro-two-sum', toc=true) %}
  <p>找出和为目标值的两个不同下标。</p>
  <p class="problem-example">[2, 7, 11] 的目标值为 9，返回 [0, 1]。</p>
  <h4>核心思路</h4>
  <p class="problem-callout">先查找互补值，再登记当前下标。</p>
  {% call solution() %}
  <pre><code class="language-python" data-code-language="python">def two_sum(nums, target):
    seen = {}
    for i, value in enumerate(nums):
        if target - value in seen:
            return [seen[target - value], i]
        seen[value] = i</code><code class="language-java" data-code-language="java">int[] twoSum(int[] nums, int target) {
    Map&lt;Integer, Integer&gt; seen = new HashMap&lt;&gt;();
    for (int i = 0; i &lt; nums.length; i++) {
        Integer previous = seen.get(target - nums[i]);
        if (previous != null) return new int[] {previous, i};
        seen.put(nums[i], i);
    }
    return new int[0];
}</code></pre>
  {% endcall %}
  {% call review() %}<p>先查后写可避免重复使用同一位置。平均时间和额外空间都是 O(n)。</p>{% endcall %}
{% endcall %}
```

较长的输入约束与示例用 example() 折叠。按需在核心思路下说明推理，插入静态图或带文字说明的演示，再给出核心代码、完整实现、复杂度与易错点。多解法可共用题意与示例，在卡内加入多组解法或选项。卡内选项只更新本卡。完整代码保留原始缩进。

## 算法示意图

题卡的视觉风格、动画节奏和代码衔接见[算法题目卡设计规范](算法题目卡设计规范.md)。
