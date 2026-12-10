# 1.2 减治（Reduce and Conquer）

每一步只求解一个规模更小的同类问题，再用这一步的信息更新结果。减一常见于前缀与逐行构造。折半也只保留一个子问题，快速幂和二分查找都能用这条思路解释。

- [1.2.1 原理与模板](#121-原理与模板)
- [1.2.2 进位与提前结束](#122-进位与提前结束)
- [1.2.3 杨辉三角与单行维护](#123-杨辉三角与单行维护)
- [1.2.4 总结与练习](#124-总结与练习)

## 1.2.1 原理与模板

1. 说明子问题的输入和结果，例如「剩下尚未处理的数字」或「前 `r` 行」。
2. 选定**缩小方式**。每次去掉一个元素可形成长度为 `n − 1` 的问题。每次折半可形成长度约为 `n / 2` 的问题。
3. 写出最小输入的答案，或找到能提前停止的条件。
4. 确定从子问题回到当前答案的更新规则。只依赖前一步时，可以将递归改成迭代，仅保留后续仍需访问的信息。

```text
solve(size):
    if size == 0:
        return 初始结果
    smaller = solve(size - 1)
    return extend(smaller, size)
```

| 缩小方式 | 调用链长度 | 例子 |
| --- | --- | --- |
| 每次减少 1 | 最坏 O(n) | 数组加一、构造杨辉三角 |
| 每次缩成约一半 | O(log n) | 快速幂、二分查找 |

调用链长度衡量问题缩小的次数。杨辉三角每次生成一行，第 `r` 次需要写入 `r` 个值，总时间为二次量级。可以对照 [1.1 分治](./recursive_DC.md#111-原理与模板) 的多分支调用树，以及 [1.3 动态规划](./recursive_DP.md#ideaology) 中不同状态之间的复用。杨辉三角整体可以按行减治，逐格观察时，同一个上一行单元也会被两个相邻位置复用。

## 1.2.2 进位与提前结束

### 66 Plus One

十进制数字数组最高位在左，求加一后的数组。示例 `[1, 2, 9]` 变成 `[1, 3, 0]`。

**核心思路。** 从个位开始处理进位。当前位小于 9 时加一并返回。当前位等于 9 时改为 0，将进位交给左边更短的前缀。所有位都处理完仍有进位时，在最前面补 1。

| 步骤 | 数组 | 进位 |
| --- | --- | --- |
| 个位是 9，写入 0 | `[1, 2, 0]` | 继续向左 |
| 十位从 2 加到 3 | `[1, 3, 0]` | 消失，返回 |

```python
def plus_one(digits):
    for i in range(len(digits) - 1, -1, -1):
        if digits[i] < 9:
            digits[i] += 1
            return digits
        digits[i] = 0

    return [1] + digits
```

**评述。** 循环会修改输入数组。最坏时间 O(n)，循环本身使用 O(1) 工作空间。全为 9 时返回一个长一位的新数组，结果数组占 O(n) 空间。末位小于 9 时只处理一位。

[LeetCode 66](https://leetcode.com/problems/plus-one/)

## 1.2.3 杨辉三角与单行维护

### 118 Pascal's Triangle

生成前 `num_rows` 行。行下标从 0 开始。给定 `num_rows = 4`，结果为 `[[1], [1, 1], [1, 2, 1], [1, 3, 3, 1]]`。

**核心思路。** 前 `r − 1` 行能直接扩展出前 `r` 行。新行两端都是 1，内部第 `j` 项等于上一行第 `j − 1` 和第 `j` 项之和。零行的结果是空列表。

| 已知末行 | 内部计算 | 新增行 |
| --- | --- | --- |
| `[1]` | 两个端点 | `[1, 1]` |
| `[1, 1]` | `1 + 1` | `[1, 2, 1]` |
| `[1, 2, 1]` | `1 + 2` 和 `2 + 1` | `[1, 3, 3, 1]` |

```mermaid
flowchart TB
    A["上一行 j−1"] --> C["新行 j"]
    B["上一行 j"] --> C
```

```python
def generate(num_rows):
    triangle = []
    for width in range(1, num_rows + 1):
        row = [1] * width
        if triangle:
            previous = triangle[-1]
            for j in range(1, width - 1):
                row[j] = previous[j - 1] + previous[j]
        triangle.append(row)
    return triangle
```

**评述。** 原递归写法先求 `generate(num_rows - 1)`，再追加新行。迭代版按相同顺序构造，省掉递归栈和外层列表的反复拼接。按单次整数运算 O(1) 计，生成 `n` 行需 O(n²) 时间和 O(n²) 输出空间，除此之外使用 O(1) 辅助空间。

**递归对照。** 让子调用返回前 `num_rows - 1` 行，追加新行后把同一个列表交给上一层。

```python
def generate_recursive(num_rows):
    if num_rows == 0:
        return []
    triangle = generate_recursive(num_rows - 1)
    previous = triangle[-1] if triangle else []
    middle = [left + right for left, right in zip(previous, previous[1:])]
    row = [1, *middle, 1] if previous else [1]
    triangle.append(row)
    return triangle
```

[LeetCode 118](https://leetcode.com/problems/pascals-triangle/)

### 119 Pascal's Triangle II

只返回下标为 `row_index` 的一行。示例 `row_index = 4`，返回 `[1, 4, 6, 4, 1]`。

**核心思路。** 同一个数组反复承载当前行。先在末尾补 1，再从右向左更新内部元素。更新 `row[j]` 时，旧的 `row[j - 1]` 仍在，旧的 `row[j]` 也尚未覆盖。

| 从 `[1, 2, 1]` 生成下一行 | 数组 |
| --- | --- |
| 追加末端 1 | `[1, 2, 1, 1]` |
| `j = 2`，读旧值 `2 + 1` | `[1, 2, 3, 1]` |
| `j = 1`，读旧值 `1 + 2` | `[1, 3, 3, 1]` |

```python
def get_row(row_index):
    row = [1]
    for width in range(2, row_index + 2):
        row.append(1)
        for j in range(width - 2, 0, -1):
            row[j] += row[j - 1]
    return row
```

**评述。** 左到右会提前覆盖尚需使用的旧值，从 `[1, 2, 1]` 会错误得到 `[1, 3, 4, 1]`。设输出长度为 `n = row_index + 1`，按单次整数运算 O(1) 计，时间 O(n²)，结果数组占 O(n) 空间，额外只用常数个变量。

[LeetCode 119](https://leetcode.com/problems/pascals-triangle-ii/)

## 1.2.4 总结与练习

| 问题 | 规模怎样缩小 | 下一步需要什么 |
| --- | --- | --- |
| 加一 | 进位时去掉已处理的末位 | 更短的前缀和一个进位 |
| 生成整张杨辉三角 | 先求前一行及之前的结果 | 上一行用于计算，历史行留作输出 |
| 只求指定的一行 | 从上一行推出当前行 | 单行数组，从右向左更新 |

1. 跟踪 `[9, 9]` 的每次写入，确定何时才需要增加一位。
2. 把第 118 题改成递归。先求前 `n − 1` 行，再用末行生成第 `n` 行。用 `num_rows = 0` 和 `1` 检查边界。
3. 从 `[1, 3, 3, 1]` 生成下一行，分别从左至右和从右至左计算。找出第一次读到已覆盖旧值的位置。
4. 对照 [1.1 快速幂](./recursive_DC.md#112-幂运算)，画出指数为 13 时的调用链，比较每次折半与每次减一的调用次数。
