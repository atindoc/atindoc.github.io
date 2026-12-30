---
title: "LeetCode 437:  Path Sum III"
date: "2026-12-30T16:36:34+08:00"
draft: false
url: "/posts/leetcode/LeetCode-437-Path-Sum-III/"
categories: ["leetcode"]
tags: ["leetcode", "前缀和"]
summary: ""
cover:
  image: "cover.png"
  alt: "LeetCode 437:  Path Sum III 封面"
---

# LeetCode 437:  Path Sum III

## 题目理解

前缀和，进入一个节点， cur_sum += node.val , 计算这个节点和 之前的prefix中储存的 差的数量， cnt = prefix.get(cur_sum - targetSum),  然后把自己的 cur_sum  加入 prefix 中， 最后退出节点的时候保存现场，prefix[cur_sum] -= 1



## 代码

```python
class Solution:
    def pathSum(self, root: Optional[TreeNode], targetSum: int) -> int:
        prefix = {0: 1}
        # dfs
        def dfs(node, cur_sum):
            if not node:
                return 0
            cur_sum += node.val 
            cnt = prefix.get(cur_sum-targetSum, 0)
            prefix[cur_sum] = prefix.get(cur_sum, 0) + 1
            cnt += dfs(node.left, cur_sum)
            cnt += dfs(node.right, cur_sum)

            prefix[cur_sum] -= 1
            return cnt 
        
        return dfs(root, 0)
```

