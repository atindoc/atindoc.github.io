---
title: "LeetCode 406: Queue Reconstruction By Height"
date: "2026-12-30T17:03:58+08:00"
draft: false
url: "/posts/leetcode/LeetCode-406-Queue-Reconstruction-By-Height/"
categories: ["leetcode"]
tags: ["hot100", "排序"]
summary: ""
cover:
  image: "cover.png"
  alt: "LeetCode 406: Queue Reconstruction By Height 封面"
---

# LeetCode 406: Queue Reconstruction By Height

## 题目理解

对输入的字符进行排序， 按照前面有几个高于等于自己身高的人，进行排序

先身高从高到低进行排序， 然后对排序后的进行处理

这样处理到后面， 身高低的后处理，放到下标的位置，会在“正确”的位置。（比如， [5, 0] 就可以放到[7, 0] 的后面而不冲突）

这样的话， 同一身高的话， 比如[7, 0] 和[7, 1],  保持正确的顺序，这样可以在正确的位置。所以排序顺序为 身高降序， k 升序。 然后再插入到位置就可以。



## 代码

```python
class Solution:
    def reconstructQueue(self, people: List[List[int]]) -> List[List[int]]:
        people.sort(key = lambda x: (-x[0], x[1]))

        ans = []
        for p in people:
            ans.insert(p[1], p)  # 注意这里是insert 而不是append

        return ans 

```

