---
title: "Golang Microservices: 61-70"
date: "2026-12-16T08:23:51+08:00"
draft: false
url: "/posts/golang/Golang-Microservices-61-70/"
categories: ["golang"]
tags: ["golang", "microservices"]
summary: ""
cover:
  image: "cover.png"
  alt: "Golang Microservices: 61-70 封面"
---

# Golang Microservices: 61-70

## 61. RabbitMQ Services Dependency

在Tiltfile中的service中添加了rabbitmq依赖。

![](image-20261216084927450.png)

<center><font color = "blue">在.yaml文件中添加了两个探针</font></center>

微服务中**自愈机制 (self-healing)**的一部分

## 62. Publishing the First Message

 在rabbitmq 的struct 中增加channel



定义了两个函数，`PublishMessage()` 和 `setupExchangesAndQueues()`



为了隔离职责，新建`events/trip_publisher.go` 

来定义**TripEventPublisher **

经典的 struct --> NewTripEventPublisher --> func



在**grpc_handler** 中，加入`h.publisher...` 的部分：

```go
if err := h.publisher.PublishTripCreated(ctx); err != nil {
	return nil, status.Errorf(codes.Internal, "failed to publish the trip created event: %v", err)
```



## 63. Message Durability

- make the queue and the message durable
  1. 设置r.channel.declare 的durable 为 `true`
  2. qmpq.Publishing 加入`DeliveryMode：amqp.Persistent` 



