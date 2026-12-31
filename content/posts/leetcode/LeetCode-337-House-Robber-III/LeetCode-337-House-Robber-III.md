---
title: "LeetCode 337: House Robber III"
date: "2026-12-31T11:31:33+08:00"
draft: false
url: "/posts/leetcode/LeetCode-337-House-Robber-III/"
categories: ["leetcode"]
tags: ["hot100", "二叉树"]
summary: ""
cover:
  image: "cover.png"
  alt: "LeetCode 337: House Robber III 封面"
---

# LeetCode 337: House Robber III

## 题目理解

简单二叉树，根据是否rob, 有两种情况 



## 代码

```python
class Solution:
    def rob(self, root: TreeNode | None) -> int:
        # dfs
        def dfs(node):
            if not node:
                return 0, 0
            left_rob, left_not = dfs(node.left)
            right_rob, right_not = dfs(node.right)
            rob = left_not + right_not + node.val
            rob_not = max(left_rob, left_not) + max(right_rob, right_not)
            return rob, rob_not 
        
        return max(dfs(root))
```

easy!
