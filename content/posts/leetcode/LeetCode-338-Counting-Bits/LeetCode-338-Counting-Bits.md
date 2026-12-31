---
title: "LeetCode 338: Counting Bits"
date: "2026-12-31T11:19:15+08:00"
draft: false
url: "/posts/leetcode/LeetCode-338-Counting-Bits/"
categories: ["leetcode"]
tags: ["leetcode", "位运算"]
summary: ""
cover:
  image: "cover.png"
  alt: "LeetCode 338: Counting Bits 封面"
---

# LeetCode 338: Counting Bits

## 题目理解

 核心在于dp, 一个dp 可以使用  >> 1, 之前的答案， 加上 num & 1 ， 作为最后的答案。

## 代码

```python
class Solution:
    def countBits(self, n: int) -> list[int]:
        dp = [0] * (n + 1)
        for i in range(1, n+1):
            dp[i] = dp[i>>1] + (i&1)
        
        return dp
```

