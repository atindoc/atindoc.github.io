---
title: "Ugly Number III (丑数)"
date: "2026-12-01T08:00:09+08:00"
draft: false
url: "/posts/leetcode/Ugly-Number-III/"
categories: ["leetcode"]
tags: ["leetcode", "binary research"]
summary: ""
cover:
  image: "cover.jpg"
  alt: "Ugly Number III 封面"
---

# Ugly Number III (丑数)

## 题目理解

```Input
n = 3
a = 2
b = 3
c = 5
```

Output:

4

解释, Ugly Number 是可以被 a/b/c 整除的一个数字, 这里输入 `2, 3, 5`, 顺序就是 `2, 3, 4, 5, 6, 8 ...`, 所以第3 个数字就是  5



## 解题思路

### 方法一: 暴力枚举

上限是 最小的数字 乘以 4, 这样一定可以找到一个, 然后参与排序,插入当前数组的最小的位置.   然后更新这个数字为其倍数, 然后接着排序, 插入.

当数组的长度等于 n 的时候, 返回结果. 

```python
x, y, z = a, b, c
for _ in range(n):
    mn = min(a, b, c)
    if mn == a:
        a += x
    if mn == b:
        b += y
    if mn == c:
        c += z
return mn
```

思路比较简单, 但是会超时. 所以采用标准解法.

这个逐个查找也比较蠢, 使用列表推导式:

```python
cur = [a, b, c]
nums = [a, b, c]
cur = [x+d if x == mn else x for x, d in zip(cur, nums)]
```



### 方法二: 二分搜索

我们先估算某个数字前面的丑数 的个数为 cnt(x), 找到cnt(x) >= n 的最小整数, 就是我们想要的结果.
\[
\begin{aligned}
|A\cup B\cup C|={}&|A|+|B|+|C|\\
&-|A\cap B|\\
&-|A\cap C|\\
&-|B\cap C|\\
&+|A\cap B\cap C|
\end{aligned}
\]
这里采用 "容斥原理" 来计算 cnt(x), 其中 A 是 x // a 的 集合, 

代码为:

```python
ab, bc, ac = lcm(a, b), lcm(b, c), lcm(a, c)
abc = lcm(a, b, c)
def cnt(x) :
    return x//a + x//b + x//c 
			- x//ab - x//bc - x//ac
    		+ x//abc
```

我们定义查找边界为:

left = min(a, b, c)

right = max(a, b, c) * n

这样就更像一个二分问题, 找到第一个 x(最小的) ,使得cnt(x) >= n, 这个数字,一定在[left, right] 之间.

二分代码如下:

```python
l, r = min(a, b, c) - 1, min(a, b, c) * n + 1
while l + 1 < r:
    mid = (l + r) // 2
    if cnt[mid] > n:
        right = mid
    else:
        left = mid
return right
```



总的代码为:

```python
class Solution:
    def nthUglyNumber(self, n: int, a: int, b: int, c: int) -> int:
        ab, bc ,ac = lcm(a, b), lcm(b, c), lcm(a, c)
        abc = lcm(a, b, c)
        def cnt(x): # 计算x 有多少个丑数, 找到最小的x
            return (x//a + x//b + x//c  
                    - x//ab - x//bc - x//ac
                    + x//abc)
        
        mn = min(a, b, c)
        l, r = mn - 1, mn * n + 1
        while l+1 < r:
            mid = (l + r) // 2
            if cnt(mid) >= n:
                r = mid
            else:
                l = mid
        return r
```

解决, 好耶!😆 🎉🎉
