---
title: "LeetCode 2076: Process Restricted Friend Requests (处理含限制条件的好友请求)"
date: "2026-11-29T04:01:26+08:00"
draft: false
url: "/posts/leetcode/LeetCode-2076.-Process-Restricted-Friend-Requests-(处理含限制条件的好友请求)/"
categories: ["leetcode"]
tags: ["leetcode", "并查集"]
summary: "用并查集维护好友关系：合并前先检查合并后的集合是否会违反 restrictions，违反则拒绝该请求，否则合并并返回 true。"
cover:
  image: "cover.jpg"
  alt: ""
---

# LeetCode 2076: Process Restricted Friend Requests (处理含限制条件的好友请求)

## 题目理解

1. person labeled from `0` to `n-1`

2. restrictions[i] = [$x_i$, $y_i$] means that person `x[i]`  and person `y[i]` cangnot become frieds.

3. requests[j] = [$u_j$, $v_j$] is a friend request 


以 Example 1 为例:

Input: 

```python
n = 3
restrictions = [[0, 1]]
requests = [[0, 2], [2, 1]]
```

Output: [true, false]

解释: people: 0, 1, 2

​	0-1 不能是朋友, 0-2 成为朋友, 如果1-2 成为朋友, 那么0-1将成为间接朋友, 所以不行.



## 解题思路:

必须统计一个request 的双方, 是不是直接限制, 和当前朋友的限制, 用Example 3为例:

```python
n = 5
restrictions = [[0, 1], [1, 2], [2, 3]]
requests = [[0, 4], [1, 2], [3, 1], [3, 4]]
```

这里: `0 - 1 x 2 x 3 - 4` ,所以 `[0, 4]` 可以成为朋友, `[1, 2]` 不行, 重点是`[3, 1]`, 这里 3 现在没有朋友, 1, 2 的朋友关系**被拒绝了**, 所以,1 也没有朋友, 因此 3 可以和 1 成为朋友, 3, 4 可以成为朋友, 因此输出:

`[true, false, true, true]`

**所以建立朋友关系, 先检查朋友, 再检查朋友的朋友, 遍历到成功为止.**



核心思想, **并查集 (一种集合)**:

每次处理一个好友请求, 核心思想为: 每次处理一个好友请求[u, v], 分为三个步骤:

- 找出两个人所在的组
- 检查两个组能不能合并
- 能合并才修改`parent`

以请求`[0, 4]` 为例, 比如请求通过后，执行了 parent[4] = 0。以后再遇到 4，`find(4)` 就返回 0，表示 4 所在的是以 0 为根的组 `{0, 4}`。

```python
# 如果两个人的根相同, 那么已经在同一个好友组里面, 返回True
if ru == rv:
    ans.append(True)
    continue
```

如果两个人的根不同, 检查有没有受限制的人会在一起:

``` python
for a, b in restrictions:
    ra, rb = find(a), find(b)
    if (ra == ru and rb == rv) or (ra == rv and rb == ru):
        ans.append(False)
        break
```

这里的想法很简单,  就是两个人不是同一个"朋友圈", 找现在的"死对头", 遍历一下, 因为u在 ra, v在 rb, 如果出现"死对头" 在两个人的朋友圈里, 那么这两个人就不能成为朋友, 

因为:

​	**如果两人成为朋友, 这样"死对头"也会成为朋友.**



## 代码

```python
class Solution:
    def friendRequests(self, n: int, restrictions: List[List[int]], requests: List[List[int]]) -> List[bool]:
        parent = list(range(n))
        size = [1] * n
        
        def find(x: int) -> int:
            while x != parent[x]:
                parent[x] = parent[parent[x]]
                x = parent[x]
            return x
        
        ans = []
        
        for u, v in requests:
            ru, rv = find(u), find(v)
            if	ru == rv:
                ans.append(True)
                continue
            
            for a, b in restrictions:
                ra, rb = find(a), find(b)
                if (ra == ru and rb == rv) or (ra == rv and rb == ru):
                    ans.append(False)
                    break
            else:
                # 没有遇到 break
                if size[ru] < size[rv]:
                    ru, rv = rv, ru
                parent[rv] = ru
                size[ru] += size[rv]
                ans.append(True)
        
        return ans
```

注意:

1. ```python
       parent[x] = parent[parent[x]]
       x = parent[x]
   ```

   这里跳跃了两层, 方便快速跳跃, 叫做"折半查询".

2. ```python
                      if size[ru] < size[rv]:
                          ru, rv = rv, ru
      ```

      这里记录了 root 的高度, 这样一个低的根可以连接到一个高的根上, 减少高度.

