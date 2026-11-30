---
title: "LeetCode: Apply Discount Every n Orders (每隔 n 个顾客打折)"
date: "2026-11-30T08:45:16+08:00"
draft: false
url: "/posts/leetcode/LeetCode-Apply-Discount-Every-n-Orders-(每隔-n-个顾客打折)/"
categories: ["leetcode"]
tags: ["leetcode"]
summary: ""
cover:
  image: "leetcode.jpg"
  alt: "LeetCode: Apply Discount Every n Orders (每隔 n 个顾客打折) 封面"
---

# LeetCode: Apply Discount Every n Orders (每隔 n 个顾客打折)

## 题目理解

首先就是, 有一个product 数组, 表示的是商品编号, 

其次是一个price 数组,表示商品的价格

然后是购买的商品数量

最后是折扣, 计算总的消费

用Example 1举例,

Input:

```pytho
["Cashier","getBill","getBill","getBill","getBill","getBill","getBill","getBill"]
[[3,50,[1,2,3,4,5,6,7],[100,200,300,400,300,200,100]],[[1,2],[1,2]],[[3,7],[10,10]],[[1,2,3,4,5,6,7],[1,1,1,1,1,1,1]],[[4],[10]],[[7,3],[10,10]],[[7,5,3,1,6,4,2],[10,10,10,9,9,9,7]],[[2,3,5],[5,3,2]]]
```

其中先输入Casher, 初始化 n, (表示第n个客户将会得到折扣), discout, products 和price数组

`Cashier(int n, int discount, int[] products, int[] prices)`

后面第一个`getbill`, 数组是`[[1, 2], [1, 2]]`,  第一个数组是编号, 第二个是数量, 所以`bill` 是`100(商品1 的价格) * 1 + 200(商品2 的价格) * 2 = 500` 



## 解题思路

如果是第n个顾客, 那么就有折扣, 不然按照普通价格计费.



## 代码

```python
class Cashier:

    def __init__(self, n: int, discount: int, products: list[int], prices: list[int]):
        self.n = n
        self.discount = discount
        self.count = 0
        self.price = dict(zip(products, prices))
        
    def getBill(self, product: list[int], amount: list[int]) -> float:
        self.count += 1
        
        cst = 0
        for id, cnt in zip(product, amount):
            cst += self.price[id] * cnt
        if self.count % self.n == 0:
            cst *= (100 - self.discount) / 100
        return float(cst)
			
```

注意:

1. 初始化的时候有一行代码`self.price = dict(zip(products, prices))`

   这里`zip` 可以把`products` 和`prices` 进行配对. 这样每次可以取出两个元素.

   然后`dict` 可以把配对做成字典, 并且把**第一个值当作key, 第二个当作value**

   这样结账的时候, 使用`self.price[2]` 就可以直接查到 商品2 的价格
