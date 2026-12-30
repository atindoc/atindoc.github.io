---
title: "LeetCode 416: Partition Equal Subset Sum"
date: "2026-12-30T16:49:42+08:00"
draft: false
url: "/posts/leetcode/LeetCode-416-Partition-Equal-Subset-Sum/"
categories: ["leetcode"]
tags: ["hot100", "0-1背包"]
summary: ""
cover:
  image: "cover.png"
  alt: "LeetCode 416: Partition Equal Subset Sum 封面"
---

# LeetCode 416: Partition Equal Subset Sum

## 题目理解

经典0-1 背包问题， 找能否组成 总和一半 的bag.



## 代码

````python
class Solution:
    def canPartition(self, nums: list[int]) -> bool:
        # 0-1 背包
        tot = sum(nums)
        if tot % 2 == 1:
            return False 
        bag = tot // 2

        dp = [False] * (bag+1)
        dp[0] = True
        for x in nums:
            for i in range(bag, x-1, -1):
                dp[i] = dp[i] or dp[i-x]
        
        return dp[bag]
````

