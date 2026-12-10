# 1.1 分治（Divide and Conquer）

把问题拆成规模更小、定义相同的子问题。先递归解决子问题，再用它们的返回值构造当前答案。

- [1.1.1 原理与模板](#111-原理与模板)
- [1.1.2 幂运算](#112-幂运算)
- [1.1.3 序列的拆分与合并](#113-序列的拆分与合并)
- [1.1.4 有序数组构造平衡树](#114-有序数组构造平衡树)
- [1.1.5 总结与练习](#115-总结与练习)

## 1.1.1 原理与模板

1. 定义 `solve(lo, hi)` 的返回值。本章统一用左闭右开区间 `[lo, hi)`。
2. **划分**。取中点 `mid`，让 `[lo, mid)` 和 `[mid, hi)` 覆盖原区间。
3. **求解**。最小规模直接返回。其余子问题的规模必须严格变小。
4. **合并**。假设子调用都满足返回值定义，说明怎样由它们得到当前答案。

```text
solve(lo, hi):
    if hi - lo <= 1:
        return 最小区间的答案
    mid = (lo + hi) // 2
    left = solve(lo, mid)
    right = solve(mid, hi)
    return combine(left, right)
```

平衡拆分的递归深度是 O(log n)。归并排序每层合计扫描 O(n) 个元素，总时间为 O(n log n)。建平衡树时每次调用只花常数时间创建和连接一个节点，总时间为 O(n)。

```mermaid
flowchart TB
    A["[5, 2, 3, 1]"] --> B["[5, 2]"]
    A --> C["[3, 1]"]
    B --> D["[2, 5]"]
    C --> E["[1, 3]"]
    D --> F["[1, 2, 3, 5]"]
    E --> F
```

图中画出归并排序的顶层拆分。两个长度为 2 的子区间会再拆到单元素，各自归并后才向上返回。

## 1.1.2 幂运算

### 50 Pow(x, n)

给定底数和整数指数，求 `xⁿ`。示例 `x = 2, n = 5`，返回 `32`。

**核心思路。** 令 `half = power(x, n // 2)`。偶次幂等于 `half * half`，奇次幂再乘一个 `x`。指数为零时返回 1。负指数先把底数取倒数、指数取正。

| 递归参数 | 回溯结果 |
| --- | --- |
| `n = 0` | `1` |
| `n = 1` | `1 × 1 × 2 = 2` |
| `n = 2` | `2 × 2 = 4` |
| `n = 5` | `4 × 4 × 2 = 32` |

```python
def my_pow(x, n):
    def power(base, exponent):
        if exponent == 0:
            return 1.0
        half = power(base, exponent // 2)
        square = half * half
        return square * base if exponent % 2 else square

    if n < 0:
        x, n = 1 / x, -n
    return power(x, n)
```

**评述。** 指数对半分解后，两半的幂值相同，只需递归一次。按调用次数看，这也是 [按常数因子缩小的减治](./recursive_RC.md#121-原理与模板)。时间与栈空间均为 O(1 + log(|n| + 1))。

[LeetCode 50](https://leetcode.com/problems/powx-n/)

### 372 Super Pow

指数由十进制数字数组给出，求 `aⁿ mod 1337`。示例 `a = 2, digits = [1, 2]`，指数是 12，结果是 `85`。

**核心思路。** 已读前缀表示指数 `p`，读入下一位 `d` 后变成 `10p + d`。设 `result = aᵖ mod 1337`，新余数就是 `result¹⁰ × aᵈ mod 1337`。两个小幂用模快速幂求出。

| 已读数字 | 当前余数 |
| --- | --- |
| 空前缀 | `1` |
| `[1]` | `1¹⁰ × 2 mod 1337 = 2` |
| `[1, 2]` | `2¹⁰ × 4 mod 1337 = 85` |

```python
def super_pow(a, digits):
    modulus = 1337

    def mod_power(base, exponent):
        base %= modulus
        result = 1
        while exponent:
            if exponent % 2:
                result = result * base % modulus
            base = base * base % modulus
            exponent //= 2
        return result

    result = 1
    for digit in digits:
        result = mod_power(result, 10) * mod_power(a, digit) % modulus
    return result
```

**评述。** 外层每次扩展一位，内层反复折半。指数的进制和模数固定时，扫描 `m` 位需 O(m) 时间、O(1) 辅助空间。乘积可以逐步取模，余数保持正确。

[LeetCode 372](https://leetcode.com/problems/super-pow/)

## 1.1.3 序列的拆分与合并

### 14 Longest Common Prefix

求一组字符串的最长公共前缀。示例 `["flower", "flow", "flower", "flute"]` 返回 `"fl"`。

**核心思路。** `solve(lo, hi)` 返回该组字符串的最长公共前缀。一个前缀要被两组共享，它必须同时是左右两组结果的前缀。比较两个结果直到首次不同的位置。

| 区间 | 返回 |
| --- | --- |
| `["flower", "flow"]` | `"flow"` |
| `["flower", "flute"]` | `"fl"` |
| 合并左右前缀 | `"fl"` |

```python
def longest_common_prefix(strings):
    def solve(lo, hi):
        if hi - lo == 1:
            return strings[lo]
        mid = (lo + hi) // 2
        left = solve(lo, mid)
        right = solve(mid, hi)

        i = 0
        limit = min(len(left), len(right))
        while i < limit and left[i] == right[i]:
            i += 1
        return left[:i]

    return solve(0, len(strings)) if strings else ""
```

**评述。** 单元素返回该字符串，空输入返回空串。设有 `n` 个字符串，最长长度为 `L`，时间上界 O(n(L + 1))。每层可能保留 O(L) 个临时前缀字符，含递归栈的辅助空间上界为 O((L + 1) log(n + 1))。

[LeetCode 14](https://leetcode.com/problems/longest-common-prefix/)

### 912 Sort an Array

用归并排序把数组按升序排列。示例 `[5, 2, 3, 1]` 返回 `[1, 2, 3, 5]`。

**核心思路。** `sort(lo, hi)` 将区间 `[lo, hi)` 排好。两段递归返回后，反复取两侧尚未消费的首项中较小者，写入缓冲区。区间处理完后，再写回原数组。

| 阶段 | 区间内容 |
| --- | --- |
| 拆分 | `[5, 2] ｜ [3, 1]` |
| 子区间各自排好 | `[2, 5] ｜ [1, 3]` |
| 合并顺序 | 右侧的 1 → 左侧的 2 → 右侧的 3 → 左侧的 5 |

```python
def merge_sort(nums):
    buffer = [0] * len(nums)

    def sort(lo, hi):
        if hi - lo <= 1:
            return
        mid = (lo + hi) // 2
        sort(lo, mid)
        sort(mid, hi)

        left, right = lo, mid
        for write in range(lo, hi):
            if left < mid and (right == hi or nums[left] <= nums[right]):
                buffer[write] = nums[left]
                left += 1
            else:
                buffer[write] = nums[right]
                right += 1

        for i in range(lo, hi):
            nums[i] = buffer[i]

    sort(0, len(nums))
    return nums
```

**评述。** 用 `<=` 在值相等时优先取左侧，保持排序的稳定性。时间 O(n log n)，辅助空间 O(n)，包括共用的缓冲区和递归栈。

[LeetCode 912](https://leetcode.com/problems/sort-an-array/)

### 23 Merge k Sorted Lists

将 `k` 条升序链表合并成一条升序链表。示例 `[1 → 4]`、`[2 → 5]`、`[3]` 合并为 `1 → 2 → 3 → 4 → 5`。

**核心思路。** 切分链表头节点的数组。每个子调用返回一条有序链表。合并两个返回值时，反复将较小的头节点接到结果末尾。一侧耗尽后，直接接上另一侧的剩余链条。

| 子问题 | 返回 |
| --- | --- |
| 左组一条 | `1 → 4` |
| 右组两条 | `2 → 3 → 5` |
| 合并两组 | `1 → 2 → 3 → 4 → 5` |

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


def merge_k_lists(lists):
    def merge(left, right):
        head = tail = ListNode()
        while left and right:
            if left.val <= right.val:
                tail.next = left
                left = left.next
            else:
                tail.next = right
                right = right.next
            tail = tail.next
        tail.next = left if left else right
        return head.next

    def solve(lo, hi):
        if lo == hi:
            return None
        if hi - lo == 1:
            return lists[lo]
        mid = (lo + hi) // 2
        return merge(solve(lo, mid), solve(mid, hi))

    return solve(0, len(lists))
```

**评述。** 代码重连已有节点，输入链表的节点须互不共享。总节点数为 `N` 时，时间上界 O(k + N log(k + 1))，递归辅助空间 O(log(k + 1))。访问空链表的头也要计入时间。

[LeetCode 23](https://leetcode.com/problems/merge-k-sorted-lists/)

## 1.1.4 有序数组构造平衡树

### 108 Convert Sorted Array to Binary Search Tree

把严格递增的数组转成高度平衡的二叉搜索树。示例 `[-3, -1, 0, 2, 4]` 可以用 0 作根。

**核心思路。** `build(lo, hi)` 返回该区间构造出的树根。中点作为根，左区间 `[lo, mid)` 的元素都比它小，右区间 `[mid + 1, hi)` 的元素都比它大。两个区间大小最多相差一，递归地取中点使两棵子树的高度也最多相差一。

| 递归区间 | 选择 |
| --- | --- |
| `[0, 5)` | 根为 0，余下元素分给左右子树 |
| `[0, 2)` 与 `[3, 5)` | 分别以 −1 和 4 为根 |
| 空区间 | 返回 `None` |

```python
class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def sorted_array_to_bst(nums):
    def build(lo, hi):
        if lo == hi:
            return None
        mid = (lo + hi) // 2
        return TreeNode(nums[mid], build(lo, mid), build(mid + 1, hi))

    return build(0, len(nums))
```

**评述。** 长度为偶数时两个中间位置都可作为根，可能得到不同的树。时间 O(n)，递归栈 O(log n)，返回的树占 O(n) 空间。

[LeetCode 108](https://leetcode.com/problems/convert-sorted-array-to-binary-search-tree/)

## 1.1.5 总结与练习

| 问题 | 子问题返回值 | 组合方式 |
| --- | --- | --- |
| 快速幂 | 一半指数对应的幂 | 平方，奇数指数补乘底数 |
| 公共前缀 | 当前组的公共前缀 | 比较左右结果的共同前缀 |
| 数组或链表归并 | 已排序的子区间或链表 | 比较两侧首项，依次写入或接链 |
| 有序数组建树 | 当前区间的树根 | 连接根和两棵子树 |

1. 手算 `my_pow(2, -3)`，写出每层传入的指数和返回值。
2. 给归并排序输入带标签的元素 `[(2, "a"), (1, "b"), (2, "c")]`，只比较第一列。用 `<=` 和 `<` 分别推演两个 2 的出列顺序。
3. 给第 23 题输入一个空头节点和两条非空链表。对照第 912 题，指出两种合并方式各怎样处理剩余部分。
4. 用四个递增元素分别选左、右两个中点建树，检查两棵树的中序遍历和每个节点的子树高度。

只有一个更小的子问题时，可以沿 [1.2 减治](./recursive_RC.md) 的单条处理链推导。多个分支反复求同一个状态时，可以参考 [1.3 动态规划](./recursive_DP.md#ideaology) 保存中间结果。
