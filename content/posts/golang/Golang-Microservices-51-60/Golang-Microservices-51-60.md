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



