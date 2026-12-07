---
title: "Golang Microservices: 41-50"
date: "2026-12-06T15:23:42+08:00"
draft: false
url: "/posts/golang/Golang-Microservices-41-50/"
categories: ["golang"]
tags: ["golang", "microservices"]
summary: ""
cover:
  image: "cover.png"
  alt: "Golang Microservices: 41-50 封面"
---

# Golang Microservices: 41-50

## 41. Implementing the Gateway Trip gRPC Client





## 42. gPRC Server implementation on Trip Service

使用gRPC 之后， 我们可以重构一下我们的`main.go` 代码。

在`ride sharing` 微服务项目中， 不同微服务之前需要相互通信， 之前使用HTTP + JSON 进行通信， 现在使用 gRPC + Protocol Buffers 进行通信。

**这里重构的是微服务的通信层， 而不是微服务的业务逻辑**



1. 导入gRPC 包

   `grpcserver "google.golang.org/grpc"`  这里使用了 Go 的 *import alias*, 将gRPC 包命名为 `grpcserver`

   同时， 现在不使用 http, 可以将 net/http 删除。

2.  定义gRPC 服务端端口

   `var GrpcAddr = ":9093"` , 表示Trip Service 将监听 TCP 的 9093 端口。

3.  

4.  

5.  
