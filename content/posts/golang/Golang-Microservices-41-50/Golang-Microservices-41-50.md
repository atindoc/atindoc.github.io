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

流程如下：

1. 导入gRPC 包

   `grpcserver "google.golang.org/grpc"`  这里使用了 Go 的 *import alias*, 将gRPC 包命名为 `grpcserver`

   同时， 现在不使用 http, 可以将 net/http 删除。

2. 定义gRPC 服务端端口

   `var GrpcAddr = ":9093"` , 表示Trip Service 将监听 TCP 的 9093 端口。

3. 创建一个支持取消操作的 Context

   ````go
   ctx, cancel := context.WithCancel(context.Background())
   defer cancel()
   ````

   这里创建了一个支持取消操作的 context, 它返回了 ctx 和 cancel. 

4. 创建监听后台操作系统的终止信号，收到信号后，调用`cancel()` , 通知main goroutine 开始关闭gRPC 服务器。

   ````go
   go func() {
       sigCh := make(chan os.Signal, 1)
       signal.Notify(sigCh, os.Interrupt, syscall.SIGTERM)
       <-sigCh
       cancel()
   }()
   ````

   **问题：** 为什么要新开一个goroutine？

   因为我们需要持续监听操作系统信号，但又不能影响 main 函数继续启动 gRPC 服务器。

   `<-sigCh` 从Channel 中接受数据，当没有信号时，会一直阻塞。

5.  创建tcp listener, 

   ````go
   lis, err := net.Listen("tcp", GrpcAddr)
   if err != nil {
       log.Fatalf("failed to listen: %v", err)
   }
   ````

   在之前， 使用http server 时，是这样写的:

   `server.ListenAndServe()`

   它会在内部帮你创建 TCP Listenter.

   而这里需要显式创建：

   `net.Listen("tcp", ":9093")` ， 这里操作系统监听 9093 端口，等待客户端建立 TCP连接。

6.  创建一个gRPC 服务器

   ```go
   grpcServer := grpcserver.NewServer()
   log.Printf("Staring gRPC server Trip service on port %s", lis.Addr().String())
   ```

7.  graceful shutdown 

   ````go
   go func() {
       if err := grpcServer.Serve(lis); err != nil {
           log.Printf("failed to serve: %v", err)
           cancel()
       }
   }()
   ````

   这里使用`goroutine` 方法，因为`Serve` 同样是一个阻塞方法，如果main 函数直接调用它，就无法执行后面的关闭逻辑。这里服务器出现故障，也会发出cancel() 。

8. wait for the shutdown signal

   ```go
   <- ctx.Done()
   ```

   等待通知取消， 这里`ctx.Done()` 获取取消通知的channel, `<-ctx.Done()` 等待取消通知，cancel可以发出取消通知。

   优雅关闭：

   ````go
   grpcServer.GracefulStop()
   ````

     

整体流程图如下：

![img](data:image/svg+xml;charset=utf-8,%3Csvg%20font-family%3D%22-apple-system-body%2C%20ui-sans-serif%2C%20-apple-system%2C%20system-ui%2C%20Segoe%20UI%2C%20Helvetica%2C%20Apple%20Color%20Emoji%2C%20Arial%2C%20sans-serif%2C%20Segoe%20UI%20Emoji%2C%20Segoe%20UI%20Symbol%22%20font-weight%3D%22400%22%20data-d-component%3D%22svg%22%20fill%3D%22currentColor%22%20style%3D%22color%3Argb(13%2C%2013%2C%2013)%22%20viewBox%3D%220%200%20340%20280%22%20width%3D%22100%25%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Crect%20x%3D%225%22%20y%3D%225%22%20width%3D%22155%22%20height%3D%2255%22%20rx%3D%226%22%20fill%3D%22%2364748b%22%20fill-opacity%3D%22.09%22%20stroke%3D%22%2364748b%22%2F%3E%3Ctext%20x%3D%2282%22%20y%3D%2227%22%20font-size%3D%2212%22%20text-anchor%3D%22middle%22%20fill%3D%22currentColor%22%3E%E4%BF%A1%E5%8F%B7%E7%9B%91%E5%90%AC%20goroutine%3C%2Ftext%3E%3Ctext%20x%3D%2282%22%20y%3D%2244%22%20font-size%3D%2211%22%20text-anchor%3D%22middle%22%20fill%3D%22%23888%22%3E%E6%94%B6%E5%88%B0%20Ctrl%20%2B%20C%3C%2Ftext%3E%3Crect%20x%3D%22180%22%20y%3D%225%22%20width%3D%22155%22%20height%3D%2255%22%20rx%3D%226%22%20fill%3D%22%2364748b%22%20fill-opacity%3D%22.09%22%20stroke%3D%22%2364748b%22%2F%3E%3Ctext%20x%3D%22257%22%20y%3D%2227%22%20font-size%3D%2212%22%20text-anchor%3D%22middle%22%20fill%3D%22currentColor%22%3EgRPC%20goroutine%3C%2Ftext%3E%3Ctext%20x%3D%22257%22%20y%3D%2244%22%20font-size%3D%2211%22%20text-anchor%3D%22middle%22%20fill%3D%22%23888%22%3E%E6%9C%8D%E5%8A%A1%E5%99%A8%E5%8F%91%E7%94%9F%E9%94%99%E8%AF%AF%3C%2Ftext%3E%3Cpath%20d%3D%22M82%2060%20V76%20H170%20M257%2060%20V76%20H170%20V91%22%20stroke%3D%22currentColor%22%20fill%3D%22none%22%2F%3E%3Crect%20x%3D%2295%22%20y%3D%2291%22%20width%3D%22150%22%20height%3D%2232%22%20rx%3D%225%22%20fill%3D%22%23d97706%22%20fill-opacity%3D%22.1%22%20stroke%3D%22%23d97706%22%2F%3E%3Ctext%20x%3D%22170%22%20y%3D%22111%22%20font-size%3D%2213%22%20text-anchor%3D%22middle%22%20fill%3D%22currentColor%22%3Ecancel()%3C%2Ftext%3E%3Cpath%20d%3D%22M170%20123%20V144%20m-4%20-5%20l4%205%20l4%20-5%22%20fill%3D%22none%22%20stroke%3D%22currentColor%22%2F%3E%3Crect%20x%3D%2260%22%20y%3D%22145%22%20width%3D%22220%22%20height%3D%2232%22%20rx%3D%225%22%20fill%3D%22%2364748b%22%20fill-opacity%3D%22.1%22%20stroke%3D%22%2364748b%22%2F%3E%3Ctext%20x%3D%22170%22%20y%3D%22165%22%20font-size%3D%2212%22%20text-anchor%3D%22middle%22%20fill%3D%22currentColor%22%3Ectx.Done()%20channel%20%E8%A2%AB%E5%85%B3%E9%97%AD%3C%2Ftext%3E%3Cpath%20d%3D%22M170%20177%20V195%20m-4%20-5%20l4%205%20l4%20-5%22%20stroke%3D%22currentColor%22%20fill%3D%22none%22%2F%3E%3Crect%20x%3D%2260%22%20y%3D%22196%22%20width%3D%22220%22%20height%3D%2232%22%20rx%3D%225%22%20fill%3D%22%2316a34a%22%20fill-opacity%3D%22.09%22%20stroke%3D%22%2316a34a%22%2F%3E%3Ctext%20x%3D%22170%22%20y%3D%22216%22%20font-size%3D%2212%22%20text-anchor%3D%22middle%22%20fill%3D%22currentColor%22%3Emain%20goroutine%20%E8%A7%A3%E9%99%A4%E9%98%BB%E5%A1%9E%3C%2Ftext%3E%3Cpath%20d%3D%22M170%20228%20V244%20m-4%20-5%20l4%205%20l4%20-5%22%20stroke%3D%22currentColor%22%20fill%3D%22none%22%2F%3E%3Crect%20x%3D%2260%22%20y%3D%22245%22%20width%3D%22220%22%20height%3D%2232%22%20rx%3D%225%22%20fill%3D%22%2316a34a%22%20fill-opacity%3D%22.09%22%20stroke%3D%22%2316a34a%22%2F%3E%3Ctext%20x%3D%22170%22%20y%3D%22265%22%20font-size%3D%2212%22%20text-anchor%3D%22middle%22%20fill%3D%22currentColor%22%3EgrpcServer.GracefulStop()%3C%2Ftext%3E%3C%2Fsvg%3E)

自此，实现了 gRPC server 的实现。接下来实现 handler 。



## 43. Preview Trip Handler - Part #1

```go
// TODO initialize our grpc handler implemenation
```

完成这里 `	grpcServer := grpcserver.NewServer()`  下面的 TODO 的代码。



根据项目的架构，gRPC Handler 接受 gRPC Client 客户端PreviewTrip的请求，解析参数，并且返回响应。

1. `gRPCHandler` 结构体

   ```go 
   type gRPCHandler struct {
   	pb.UnimplementedTripServiceServer
   
   	service domain.TripService
   }
   ```

   `service domain.TripService` ：一个结构体字段 ，用于保存Service 层的接口。有了这个字段，Handler 就可以通过 `h.service` 来调用Service 层提供的方法。

2.  `NewGRPCHandler` 构造函数

   ```go
   func NewGRPCHandler(server *grpc.Server, service domain.TripService) *gRPCHandler {
   	handler := &gRPCHandler{
   		service: service,
   	}
   	pb.RegisterTripServiceServer(server, handler)
   	return handler
   }
   ```

   - 创建Handler 实例。

   - 注册gRPC 服务：`pb.RegisterTripServiceServer(server, handler)` ，这行代码告诉 gRPC Server:

     > 当客户端调用 TripService 中的 RPC 方法时，由这个 handler 负责处理。

   - 返回Handler 的指针

     `return Hanlder`  返回刚刚创建的Handler 的实例。

3.  `PreviewTrip` 方法

   ```go
   func (h *gRPCHandler) PreviewTrip(context.Context, *pb.PreviewTripRequest) (*pb.PreviewTripResponse, error) {
   	return nil, status.Errorf(codes.Unimplemented, "method PreviewTrip not Unimplemented")
   }
   ```

   

   

## 44. Preview Trip Handler - Part #2



`pkg/types/typse.go :` 将 OSRM API 返回的 JSON 路线数据，转换成 gRPC 使用的Protobuf 数据结构。





## 46. Why & What are Ride Fares

1. User previews trip -> `EstimatePackagesPriceWithRoute(route) calculate prices based on route.

2. Price are stored in DB with `GenerateTripFares`.

3. With user create trip, they must reference a valid stored fare ID.

4. This prevents price manipulation since the fare must exist and be valid.

   

## 47. Ride Pricing Estimation

1. `types.go:` 

     

2. `func estimateFareRoute:` 

- distance

- time

- car price

  

3.   Pricing Config,  在 `types.go` 中

   ```go
   type PricingConfig struct {
   	pricePerkm       float64
   	pricingPerMinute float64
   }
   ```

   默认值：

   ```go
   func DefaultPricingConfig() *PricingConfig {
   	return &PricingConfig{
   		pricePerUnitOfDistance: 1.5,
   		pricingPerMinute:       0.25,
   	}
   }
   ```

4.   增加了一个`TripRepository` 接口的功能：

   `SavaRideFare`

 

5.  **GenerateTripFares: **

   ```go
   func (s *service) GenerateTripFares(ctx context.Context, rideFares []*domain.RideFareModel, userID string) ([]*domain.RideFareModel, error) {
       // 这里fares 用于保存的rideFares 列表
   	fares := make([]*domain.RideFareModel, len(rideFares))
   
   	for i, f := range rideFares {
   		id := primitive.NewObjectID() 
   		fare := &domian.RideFareModel{  // 产生新的fare
   			UserID:            userID,
   			ID:                id,
   			TotalPriceInCents: f.TotalPriceInCents,
   			PackageSlug:       f.PackageSlug,
   		}		// 调用s.repo 的SavaRideFare 方法
   		if err := s.repo.SaveRideFare(ctx, fare); err != nil {
   			return nil, fmt.Errorf("failed to save trip fare: %w", err)
   		}
   
   		fares[i] = fare  // 保存
   	}
   
   	return fares, nil
   }
   ```

   



## 48. Implementing the TripStart gRPC handler

Create Trip -> Publish an Event -> "trip.event.created"  <- Driver Service -> Looking for a driver

找到了 司机， 就同时通知 Driver 和 User.

