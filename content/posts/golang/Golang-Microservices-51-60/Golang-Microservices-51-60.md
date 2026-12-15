---
title: "Golang Microservices: 51-60"
date: "2026-12-12T11:30:36+08:00"
draft: false
url: "/posts/golang/Golang-Microservices-51-60/"
categories: ["golang"]
tags: ["golang", "microservices"]
summary: ""
cover:
  image: "cover.png"
  alt: "Golang Microservices: 51-60 封面"
---

# Golang Microservices: 51-60

## 51. Kubernetes Components

### 1. Kube-api



### 2.Scheduler

- Assigns pods to new nodes based on their current usage.
- Decides which node will run a new container.
- So when you define a new workload for k8s, you can tell it how much resources, CPU and RAM it needs. And then the scheduler will make sure to find the most appropriate node for it.



What are **Pods** and **Nodes** ?

**Node:**

- Think of a Node as a physical or virtual machine
- It's the actual cmputer/server where everything runs
- In our case, we have one node called "minikube"
- Nodes are the workers that run your  applications

**Pod: **

- The smallest deployable unit in Kubernetes
- A pod is like a contaner wrapper
- Usually contains one main container (but can have multiple)
- Pods run on Nodes
- Think of Pods as the "units of work" in Kubernetes



Hierarchy in Our Project:

1. Node

   - "minikube"
   - where everything runs

2.  Workloads(Deployments)

   - `api-gateway:` 
   - `trip-service:`
   - `web:`
   - These deployments manage our pods 

3.  Pods

   - api-gateway-d795f9c4-dn2gq 

   - trip-service-77b8bbf767-5tq4v 

   - web-68c76f65d-khzf6 

   - Each pod is running one of our microservices

     

### 3. What happened when we create a new pod?

**Kubelet:** It's the agent that runs on each node and makes sure everything is working as it should.

Reponsible for:

- Creating pods.
- Starting containers.
- Restarts failed containers.
- Terminates pods when needed.



Kubelets communicate with the *Control Plane* as well:

- Receives instructions from API Server
- Reports pod status back to API Server
- Updates node status





## 52. Creating Deployment Files

[Kubenetes Bases](https://kubernetes.io/docs/tutorials/kubernetes-basics/)

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx-deployment
spec:
  selector:
    matchLabels:
      app: nginx
  replicas: 2 # tells deployment to run 2 pods matching the template
  template:
    metadata:
      labels:
        app: nginx
    spec:
      containers:
      - name: nginx
        image: nginx:1.14.2
        ports:
        - containerPort: 80
```

`  type: LoadBalancer:` determines how the Service is exposed.

- "ClusterIP"
- "ExternalName"
- "LoadBalancer"
- "NodePort"

部署`driver-service-deployment.yaml` --->  `driver-service` 文件夹  ---> `main.go` 

![image-20261213095419811](image-20261213095419811.png)

这里第一次使用 `kubectl get service` 和 `kubectl get deployments` 无法查询到结果。

![image-20261213100239233](image-20261213100239233.png)

恭喜，Codex 获得了MVP! 我就是个躺赢狗，纯轮椅选手。

![image-20261213101108007](image-20261213101108007.png)

你真是个天才！:+1:👍👍

![image-20261213103314549](image-20261213103314549.png)

芜湖，打印成功！

学习如何添加一个新的Service.



## 53. Doing our first production deployment

### Pre steps

1. Create GCP Account and Project
2. Add a billing (if required, not sure if free tier requires it)
3. Enable Artifact Registry



用`project-id` 代替 **{PROJECT_ID}**

![image-20261213130451813](image-20261213130451813.png)

**注意：**

- 这里up 使用的Google Cloud, 我这里没有google, 所以我使用的是阿里云。

把`api-gateway` 推送到阿里云ACR：

- 确认控制台已经创建了`api-gateway` 仓库。然后运行下面的命令。

  ````bash
  ACR_HOST='crpi-hdazzlqpgqk6ks0r.cn-shanghai.personal.cr.aliyuncs.com'
  ACR_NAMESPACE='ride-sharing-tjk'
  IMAGE="$ACR_HOST/$ACR_NAMESPACE/trip-service:v0.1.0"
  
  sudo docker build --platform linux/amd64 \
    -f infra/production/docker/trip-service.Dockerfile \
    -t "$IMAGE" .
  
  sudo docker push "$IMAGE"
  ````

  push `trip-service`  只要更改`api-gateway` 就可以。

​	

​	[Vercel: Your complete platform for the web]()



## 54. Boostrapping the Service

1. CV 大法

   ![image-20261213191433222](image-20261213191433222.png)

   去掉这里的`trip-service` 

2.  **proto folder：**

    

3.  创建`grpc_handler.go` 和 `service.go` 

4. 



## 55. Small Tiltfile Compilation Fix

移除`Tiltfile` 中 的*driver-service/main.go* 中的*main.go*



## 57. Final Adjustments to the Route





## 58. Introduction to Async communication

> "Instead of direct communication, let's use a **highly available middleman** where we can send message and it handles how to deliver them, to the right destination."



### RabbitMQ

- **Message broker: ** ---> Accepts and foward messages.
- **Prodecer: ** ---> A program that send message
- **Consumer:** ---> A program that consumes messages
- **Messages.**

- **Queue:** Strorage for message, it's like a buffer.



So a **producer** sends **messages** to **queues** and **consumers** read from them.



Trip Service  --> Queue  <-- Driver Service



## 59. Setting up RabbitMQ

1. 安装RabbitMQ

   ````bash
   # latest RabbitMQ 4.x
   docker run -it --rm --name rabbitmq -p 5672:5672 -p 15672:15672 rabbitmq:4-management
   ````

<center><font color = "blue">docker 安装RabbitMQ</font></center>

2. 建立`rabbitmq-deployment.yaml` 文件

3. 编辑Tiltfile 文件, secrets.yaml （.gitnore）

   Kubernetes 拓展 （可以补全secret的内容）

   - [x] 登陆rabbitmq

     ![image-20261215094000790](image-20261215094000790.png)

   <center><font color = "brown">感谢GPT，你又是MVP!</font></center>

   ![image-20261215094932723](image-20261215094932723.png)

   <center><font color = "green"> kubectl get services 得到rabbitmq<font><center>

## 60. Connecting to RabbitMQ

在`main.go` 中，加入**RabbitMQ：**

````go
	// RabbitMQ connection
	conn, err := amqp.Dial(env.GetString("RabbitMQ_URI", "amqp://guest:guest@rabbitmq:5672/"))
	if err != nil {
		log.Fatal("failed to connect to rabbitmq")
		return
	}
	defer conn.Close()
````

