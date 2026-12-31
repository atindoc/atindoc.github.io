---
title: "LeetCode 394. Decode String"
date: "2026-12-31T10:39:57+08:00"
draft: false
url: "/posts/leetcode/LeetCode-394.-Decode-String/"
categories: ["leetcode"]
tags: ["string", "hot100"]
summary: ""
cover:
  image: "cover.png"
  alt: "LeetCode 394. Decode String 封面"
---

# LeetCode 394. Decode String

## 题目理解

遍历s, 然后根据遇到的 ']' 和 '[' ,  不同的情况，进行分析。



## 代码

```python
class Solution(object):
    def decodeString(self, s):
        """
        :type s: str
        :rtype: str
        """
        st = []
        for ch in s:
            if ch != ']':
                st.append(ch)
            else:
                tmp = ""
                while st[-1] != '[':
                    tmp = st.pop() + tmp 
                st.pop()
                # 数字
                cnt = ""
                while st and st[-1].isdigit():
                    cnt = st.pop() + cnt 
                
                tmp = tmp * int(cnt)
                st.append(tmp)

        ans = ""
        while st:
            ans = st.pop() + ans 
        
        return ans 
```

