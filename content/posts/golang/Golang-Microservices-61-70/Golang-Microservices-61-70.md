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

微服务中 **自愈机制 (self-healing)** 的一部分

## 62. Publishing the First Message

 在rabbitmq 的struct 中增加channel



定义了两个函数，`PublishMessage()` 和 `setupExchangesAndQueues()`



为了隔离职责，新建`events/trip_publisher.go` 

来定义 **TripEventPublisher**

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

即便如此，如果没有在k8s中进行配置，`kind： Deployment` 那么还是不会进行保存。修改一下rabbitmq.yaml 

实现了对rabbitmq 保存的持久化。



## 64. Consuming Messages

在`rabbitmq.go` 中创造ConsumeMessages 方法

trip_consumer.go:

- struct : rabbitmq
- func: NewTripConsumer
- Listen: 

在 `main.go` 中进行调用：

```go
consumer := NewTripConsumer(rabbitmq)

go func() {
	if err := consumer.Listen(); err != nil {
		log.Fatalf("failed to listen to the message: %v", err)
	}
}()
```



## 65. Message Distribution & Acknowledgement

​	为了防止在每个service中使用`msg.Ack(false)` （容易遗忘），在`rabbitmq.go` 中使用。

​	最后有一个 **more robost** 的approach， 代码如下：

```go
go func() {
    for msg := range msgs {
        log.Printf("Received a message: %s", msg.Body)
        // Nack the message. Set requeue to false to avoid immediate redelivery loop
        // Consider a dead-letter exchange (DLQ) or a more sophisticated retry mechanism for production.
        if err := handler(ctx, msg); err != nil {
            log.Printf("Error: Failed to handle message %v. Message Body: %s", err, msg.Body)
            if nackErr := msg.Nack(false, false); nackErr != nil {
                log.Printf("ERROR: Failed to Nack Message: %v", nackErr)
            }
            // Continue to the next message
            continue
        }
        // Only Ack if the handler succeeds
        if ackErr := msg.Ack(false); ackErr != nil {
            log.Printf("ERROR: Failed to Ack message: %v. Message body: %s", ackErr, msg.Body)
        }
    }
}()
```



## 66. Fair Despatch

进行fairDiapatch 的设计，一个worker 只有ack 了之前的消息，才能得到下一个message.

在`trip_consumer.go` 中加入一行代码：

```go
	// Set prefetch to 1 for fair dispatch
	// This tells RabbitMQ not to give more than one message to a service at a time.
	// This workder will only get the next message after it has acknowledged the previous one.
	err := r.Channel.Qos(
		1,     // prefetch count
		0,     // prefetch size
		false, // global
	)
	if err != nil {
		return fmt.Errorf("failed to set Qos: %v", err)
	}
```



## The Pub - Sub Pattern

> "I'm going to give every bit of information I know."

"The core idea in the messaging model in RabbitMQ is that the **producer never sends any messages to a queue.** Actually, quite often the producer doesn't even know if a message will be delivered to any queue at all."



- When a message is published to *TripExchange* with a routing key like trip.event.driver_assighed with a routing key like trip.event.driver_assigned, the exchange looks at its bindings.
- It finds that NotifyDriverAssignQueue is bound with the matching pattern trip.event.driver_assigned
- So, the message is routed to NotifyDriverAssignQueue.



## 68. Implementiing the Exchage & Topics flow

```go
	err := r.Channel.ExchangeDeclare(
		TripExchange, // name
		"topic",      // type
		true,        // durability
		false,        // auto-deleted
		false,        // internal
		false,        // no-wait
		nil,          // arguments
	)
```

<center>在rabbitmq.go中添加ExchangeDeclare</center>



## 69. JSON Message Sending & Consuming

DriverService 需要使用TripModel， 然而TripModel 是在internal/domain下面的，这里有两个解决方案：

- TripModel 放到shared/types 里面
- 使用ToProto()



这节课有点复杂，我们先略过。目前driver-service 有bug，等待修复后点击查看json.



## 70. Finding a Suitable Driver

We are going to find a driver.

Golang 中的 +v 和 v, 其中 +v 可以打印结构体的字段名字 



![](image-20261218111648244.png)

<center><font color = "purple">流程图如图</font></center>
