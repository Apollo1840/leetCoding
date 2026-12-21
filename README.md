# 观解 · Guanjie

观解是一个用图解、交互演示和 Python、Java 代码讲解 LeetCode 常见算法的中文知识库。它按解题方法组织内容，让你在读完一道题后，能认出哪些题可以沿用同一个思路，以及题目条件变了以后，状态或代码要怎么改。

[打开观解](https://apollo1840.github.io/leetCoding/) · [浏览 Markdown 笔记](markdown/README.md) · [查看站点维护指南](html/README.md)

## 观解怎么讲一道题

专题从概念和基本写法出发，再用经典题说明方法如何迁移。以字母异位词为例，先观察两个单词的字符频次如何抵消，再用同一个频次签名给一组单词分类，最后在固定长度的窗口里，随着字符移入和移出更新频次。[试读字母异位词专题](https://apollo1840.github.io/leetCoding/html/ds.html#hash-anagram)

有交互演示的地方，可以逐步观察队列、指针或搜索路径的变化。题卡把题意、样例、核心思路和代码放在一起，部分题卡还提供可展开的完整实现、复杂度和易错点。复习时，可以先用演示预测下一步，再对照代码验证自己的理解。

## 从哪里开始

| 栏目 | 可以学到什么 | 推荐入口 |
| --- | --- | --- |
| **DS** · 数据结构 | 哈希集合和哈希表怎么用于判存在、计数和定位，优先队列怎么维护 Top K | [哈希计数](https://apollo1840.github.io/leetCoding/html/ds.html#hash-counter) · [固定容量 Top K](https://apollo1840.github.io/leetCoding/html/ds.html#heap-top-k) |
| **TS** · 搜索与遍历 | BFS 的分层与多源搜索、DFS 和回溯如何组织待访问状态 | [多源 BFS](https://apollo1840.github.io/leetCoding/html/ts.html#bfs-multi) · [DFS 回溯互动教程](https://apollo1840.github.io/leetCoding/html/dfs-backtracking.html#backtracking-tutorial) |
| **2-pointers** · 双指针 | 左右指针、快慢指针、二分和双序列扫描中的移动规则 | [双指针综述](https://apollo1840.github.io/leetCoding/html/2-pointers.html#overview) · [二分](https://apollo1840.github.io/leetCoding/html/2-pointers.html#binary-search) |
| **Recursive** · 递归方法 | 分治和减治怎么拆子问题，动态规划怎么定义状态和推导转移 | [分治](https://apollo1840.github.io/leetCoding/html/recursive.html#divide-and-conquer) · [零钱兑换](https://apollo1840.github.io/leetCoding/html/recursive.html#coins-change) |

## 仓库结构

- [`html/`](html/README.md) 存放观解站点，其中 [`content/`](html/content/README.md) 是专题正文和题卡，[栏目配置](html/site.json) 决定页面和专题的组织方式，[兰台](html/lantai/README.md) 提供通用构建器和导航。
- [`markdown/`](markdown/README.md) 存放独立的算法笔记，涵盖解题方法、题目分类和输入结构等专题。
