---
title: "Smallest String With Swaps (交换字符串中的元素)"
date: "2026-12-02T06:58:00+08:00"
draft: false
url: "/posts/leetcode/Smallest-String-With-Swaps-(交换字符串中的元素)/"
categories: ["leetcode"]
tags: ["leetcode", "并查集"]
summary: ""
cover:
  image: "cover.jpg"
  alt: "Smallest String With Swaps (交换字符串中的元素) 封面"
---

# Smallest String With Swaps (交换字符串中的元素)

## 题目理解

Input:

```py
s = "dcab"
pairs = [[0, 3], [1, 2]]
```

Output: `"bacd"`

这里`pairs` 可以交换元素的位置, 来得到最小的` lexicographically smalles string` ,这里为例, `0, 3` 一组, `1, 2` 一组, 把它们的元素, 小的单词排到前面, 得到

`"bacd"` . 使用并查集的思想,这个题目会好做很多.



## 题目思路

先把pairs 中的相关的数组放到同一个并查集中, 然后遍历并查集, 把并查集中的数字, 按照 "从小到大" 重新排序.

并查集的`find` 和`union` 都是标准模板, 真正需要学习的是并查集后面的操作.



### 遍历pairs 进行合并

```py
for a, b in pairs:
    union(a, b)
```

### 按照根节点收集字符

```python
groups = defaultdict(list)
for i, c in enumerate(s):
    grous[find(i)].append(c)
```

### 集合中的字符降序排列

```python
for chars in groups.values():
    chars.sort(reverse = True)
```

### 对结果进行汇总

```python
ans = []  # ans

for i in range(n):
    ans.append(groups[find(i)].pop())
```

遍历每一个"下标", 找到其所在的group, 其group pop的就是`应该` 放在这个位置的字母.



## 代码

```py
class Solution:
    def smallestStringWithSwaps(self, s: str, pairs: List[List[int]]) -> str:
        # 并查集
        n = len(s)
        parent = list(range(n))
        size = [1] * n
        
        # find(x)
        def find(x):
            while x != parent[x]:
                parent[x] = parent[parent[x]]
                x = parent[x]
            return x
        
        # union(x, y)
        def union(x, y):
            rx, ry = find(x), find(y)
            if rx == ry:
                return 
            if size[rx] < size[ry]:
                rx, ry = ry, rx
            parent[ry] = rx
            size[rx] += size[ry]

        # 对pairs 进行合并
        for a, b in pairs:
            union(a, b)
            
        # groups 存储
        groups = defaultdict(list)
        for i, c in enumerate(s):
            groups[find(i)].append(c)
        
        # 对groups 进行sort
        for chars in groups.values():
            chars.sort(reverse = True)
        
        # 遍历, pop, 加入ans
        ans =  []
        for i in range(n):
            ans.append(groups[find(i)].pop())
        
        return "".join(ans)
```

结束!
