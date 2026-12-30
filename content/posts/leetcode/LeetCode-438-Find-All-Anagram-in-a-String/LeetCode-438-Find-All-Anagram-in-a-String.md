---
title: "LeetCode 438: Find All Anagram in a String"
date: "2026-12-30T15:44:35+08:00"
draft: false
url: "/posts/leetcode/LeetCode-438-Find-All-Anagram-in-a-String/"
categories: ["leetcode"]
tags: ["leetcode", "滑动窗口"]
summary: ""
cover:
  image: "cover.png"
  alt: "LeetCode 438: Find All Anagram in a String 封面"
---

# LeetCode 438: Find All Anagram in a String



## 题目理解

经典滑动窗口，用hash 统计每个单词出现的频率， 然后比较。

用一个window, 来统计窗口内的哈希， 然后和  p 中的比较。

首先统计p中的字符， 

- 初始化滑动窗口 
- 窗口右移， 抛出左侧（i-n)， 加入右侧 (i)



## 代码

```python
class Solution:
    def findAnagrams(self, s: str, p: str) -> list[int]:
        m, n = len(s), len(p)
        if m < n:
            return []
            
        ans = []

        # 统计p中字符
        p_cnt = [0] * 26 
        w_cnt = [0] * 26 
        for ch in p:
            p_cnt[ord(ch) - ord('a')] += 1
        
        # 初始化滑动窗口
        for i in range(n):
            w_cnt[ord(s[i]) - ord('a')] += 1
        
        if p_cnt == w_cnt:
            ans.append(0)

        # 统计后面的字符
        for i in range(n, m):
            l = ord(s[i-n]) - ord('a')
            w_cnt[l] -= 1
            r = ord(s[i]) - ord('a')
            w_cnt[r] += 1
            if p_cnt == w_cnt:
                ans.append(i-n+1)
        
        return ans 
```

