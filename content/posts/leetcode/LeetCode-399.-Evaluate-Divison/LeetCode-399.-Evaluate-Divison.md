---
title: "LeetCode 399. Evaluate Divison"
date: "2026-12-31T09:05:31+08:00"
draft: false
url: "/posts/leetcode/LeetCode-399.-Evaluate-Divison/"
categories: ["leetcode"]
tags: ["leetcode", "graph"]
summary: ""
cover:
  image: "cover.png"
  alt: "LeetCode 399. Evaluate Divison 封面"
---

# LeetCode 399. Evaluate Divison

## 题目理解

建立图表， 从 a -> b -> c, 用cur 代表当前的字符 a/ b ，然后c 代表 end, if cur == end, 那就结束了， 

## 代码

```python
class Solution:
    def calcEquation(self, equations: List[List[str]], values: List[float], queries: List[List[str]]) -> List[float]:
        g = defaultdict(list)
        for (a, b), v in zip(equations, values):
            g[a].append([b, v])
            g[b].append([a, 1.0 /v])

        # dfs 
        def dfs(cur, end, tot):
            if cur == end:
                nonlocal res 
                res = tot 
                return True 
            vis.add(cur)
            for nxt, v in g[cur]:
                if nxt not in vis:
                    if dfs(nxt, end, tot*v):
                        return True 
            return False 

        lst = []
        for start, end in queries:
            vis = set()
            res = -1.0
            if start in g and end in g:
                dfs(start, end, 1)
            lst.append(res)
        return lst         
```

