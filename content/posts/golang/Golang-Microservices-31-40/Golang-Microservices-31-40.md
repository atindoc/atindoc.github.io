---
title: "Golang Microservices: 31-40"
date: "2026-12-01T13:57:37+08:00"
draft: false
url: "/posts/golang/Golang-Microservices-31-40/"
categories: ["golang"]
tags: ["golang", "microservices"]
summary: ""
cover:
  image: "cover.png"
  alt: "Golang Microservices: 31-40 封面"
---

# Golang Microservices: 31-40



## 32. External API communication (OSRM)

[**OSRM:** Open Source Routing Machine - C++ bakcend](https://github.com/Project-OSRM/osrm-backend)

```go
type TripService interface {
	CreateTrip(ctx context.Context, fare *RideFareModel) (*TripModel, error)
    // 新建一个GetRoute
	GetRoute(ctx context.Context, pickup, destinationi *types.Coordinate) (*types.Route, error)
}
```



下面是*func GetRoute* , 来自*Service* 层.

```go
func GetRoute(ctx context.Context, pickup, destination *types.Coordinate) (*types.OsrmApiResponse, error) {
	url := fmt.Sprintf(
		"https://router.project-osrm.org/route/v1/driving/%f,%f;%f,%f?overview=full&geometries=geojson",
		pickup.Longitude,
		pickup.Latitude,
		destination.Longitude,
		destination.Latitude,
	)

	resp, err := http.Get(url)
	if err != nil {
		return nil, fmt.Errorf("failed to fetch route from OSRM API: %v", err)
	}

	defer resp.Body.Close() // 保证资源清理

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("failed to read the response: %v", err)
	}

	var routeResp types.OsrmApiResponse
	if err := json.Unmarshal(body, &routeResp); err != nil {
		return nil, fmt.Errorf("failed to parse response %v", err)
	}

	return &routeResp, nil
}
```



## 33. Preparing for External API Failures





## 34. Graceful shutdown (优雅关闭)



pkg.go.dev/net/http#Server.Shutdown



### 整体执行流程

![img](data:image/svg+xml;charset=utf-8,%3Csvg%20font-family%3D%22-apple-system-body%2C%20ui-sans-serif%2C%20-apple-system%2C%20system-ui%2C%20Segoe%20UI%2C%20Helvetica%2C%20Apple%20Color%20Emoji%2C%20Arial%2C%20sans-serif%2C%20Segoe%20UI%20Emoji%2C%20Segoe%20UI%20Symbol%22%20font-weight%3D%22400%22%20data-d-component%3D%22svg%22%20fill%3D%22currentColor%22%20style%3D%22color%3Argb(13%2C%2013%2C%2013)%22%20viewBox%3D%220%200%20340%20365%22%20width%3D%22100%25%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Crect%20x%3D%22105%22%20y%3D%228%22%20width%3D%22130%22%20height%3D%2235%22%20rx%3D%227%22%20fill%3D%22%2364748b%22%20fill-opacity%3D%22.13%22%20stroke%3D%22%2364748b%22%2F%3E%3Ctext%20x%3D%22170%22%20y%3D%2230%22%20font-size%3D%2212%22%20fill%3D%22currentColor%22%20text-anchor%3D%22middle%22%3Emain()%20%E4%B8%BB%E7%A8%8B%E5%BA%8F%3C%2Ftext%3E%3Cpath%20d%3D%22M170%2043%20V58%20H83%20V77%20M170%2058%20H257%20V77%22%20stroke%3D%22currentColor%22%20stroke-opacity%3D%22.55%22%20fill%3D%22none%22%2F%3E%3Cpath%20d%3D%22M79%2071%20L83%2077%20L87%2071%20M253%2071%20L257%2077%20L261%2071%22%20stroke%3D%22currentColor%22%20fill%3D%22none%22%2F%3E%3Crect%20x%3D%225%22%20y%3D%2277%22%20width%3D%22156%22%20height%3D%2261%22%20rx%3D%227%22%20fill%3D%22%233b82f6%22%20fill-opacity%3D%22.09%22%20stroke%3D%22%233b82f6%22%2F%3E%3Ctext%20x%3D%2283%22%20y%3D%2294%22%20font-size%3D%2212%22%20font-weight%3D%22bold%22%20fill%3D%22%233b82f6%22%20text-anchor%3D%22middle%22%3E%E5%AD%90%20Goroutine%3C%2Ftext%3E%3Ctext%20x%3D%2283%22%20y%3D%22112%22%20font-size%3D%2211%22%20fill%3D%22currentColor%22%20text-anchor%3D%22middle%22%3EListenAndServe()%3C%2Ftext%3E%3Ctext%20x%3D%2283%22%20y%3D%22127%22%20font-size%3D%2210%22%20fill%3D%22currentColor%22%20text-anchor%3D%22middle%22%3E%E8%BF%90%E8%A1%8C%20HTTP%20Server%3C%2Ftext%3E%3Crect%20x%3D%22179%22%20y%3D%2277%22%20width%3D%22156%22%20height%3D%2261%22%20rx%3D%227%22%20fill%3D%22%2364748b%22%20fill-opacity%3D%22.09%22%20stroke%3D%22%2364748b%22%2F%3E%3Ctext%20x%3D%22257%22%20y%3D%2294%22%20font-size%3D%2212%22%20font-weight%3D%22bold%22%20fill%3D%22currentColor%22%20text-anchor%3D%22middle%22%3E%E4%B8%BB%20Goroutine%3C%2Ftext%3E%3Ctext%20x%3D%22257%22%20y%3D%22112%22%20font-size%3D%2211%22%20fill%3D%22currentColor%22%20text-anchor%3D%22middle%22%3Esignal.Notify()%3C%2Ftext%3E%3Ctext%20x%3D%22257%22%20y%3D%22127%22%20font-size%3D%2210%22%20fill%3D%22currentColor%22%20text-anchor%3D%22middle%22%3E%E6%B3%A8%E5%86%8C%E9%80%80%E5%87%BA%E4%BF%A1%E5%8F%B7%E7%9B%91%E5%90%AC%3C%2Ftext%3E%3Cpath%20d%3D%22M83%20138%20V158%20M257%20138%20V158%22%20stroke%3D%22currentColor%22%20stroke-opacity%3D%22.5%22%2F%3E%3Crect%20x%3D%225%22%20y%3D%22158%22%20width%3D%22156%22%20height%3D%2239%22%20rx%3D%226%22%20fill%3D%22%23ef4444%22%20fill-opacity%3D%22.08%22%20stroke%3D%22%23ef4444%22%2F%3E%3Ctext%20x%3D%2283%22%20y%3D%22174%22%20font-size%3D%2211%22%20fill%3D%22currentColor%22%20text-anchor%3D%22middle%22%3EserverErrrors%3C%2Ftext%3E%3Ctext%20x%3D%2283%22%20y%3D%22188%22%20font-size%3D%2210%22%20fill%3D%22%23ef4444%22%20text-anchor%3D%22middle%22%3E%E6%9C%8D%E5%8A%A1%E5%99%A8%E8%BF%94%E5%9B%9E%E9%94%99%E8%AF%AF%3C%2Ftext%3E%3Crect%20x%3D%22179%22%20y%3D%22158%22%20width%3D%22156%22%20height%3D%2239%22%20rx%3D%226%22%20fill%3D%22%23d97706%22%20fill-opacity%3D%22.08%22%20stroke%3D%22%23d97706%22%2F%3E%3Ctext%20x%3D%22257%22%20y%3D%22174%22%20font-size%3D%2211%22%20fill%3D%22currentColor%22%20text-anchor%3D%22middle%22%3Eshutdown%3C%2Ftext%3E%3Ctext%20x%3D%22257%22%20y%3D%22188%22%20font-size%3D%2210%22%20fill%3D%22%23d97706%22%20text-anchor%3D%22middle%22%3E%E6%94%B6%E5%88%B0%20Ctrl%2BC%20%E7%AD%89%E4%BF%A1%E5%8F%B7%3C%2Ftext%3E%3Cpath%20d%3D%22M83%20197%20V210%20H170%20V222%20M257%20197%20V210%20H170%22%20stroke%3D%22currentColor%22%20stroke-opacity%3D%22.5%22%20fill%3D%22none%22%2F%3E%3Crect%20x%3D%2295%22%20y%3D%22222%22%20width%3D%22150%22%20height%3D%2236%22%20rx%3D%227%22%20fill%3D%22%238b5cf6%22%20fill-opacity%3D%22.12%22%20stroke%3D%22%238b5cf6%22%2F%3E%3Ctext%20x%3D%22170%22%20y%3D%22237%22%20font-size%3D%2212%22%20font-weight%3D%22bold%22%20fill%3D%22currentColor%22%20text-anchor%3D%22middle%22%3Eselect%3C%2Ftext%3E%3Ctext%20x%3D%22170%22%20y%3D%22250%22%20font-size%3D%2210%22%20fill%3D%22currentColor%22%20text-anchor%3D%22middle%22%3E%E7%AD%89%E5%BE%85%E4%BB%BB%E6%84%8F%E4%B8%80%E4%B8%AA%20Channel%3C%2Ftext%3E%3Cpath%20d%3D%22M170%20258%20V273%20H83%20V287%20M170%20273%20H257%20V287%22%20stroke%3D%22currentColor%22%20stroke-opacity%3D%22.5%22%20fill%3D%22none%22%2F%3E%3Crect%20x%3D%225%22%20y%3D%22287%22%20width%3D%22156%22%20height%3D%2240%22%20rx%3D%226%22%20fill%3D%22%23ef4444%22%20fill-opacity%3D%22.08%22%20stroke%3D%22%23ef4444%22%2F%3E%3Ctext%20x%3D%2283%22%20y%3D%22303%22%20font-size%3D%2211%22%20fill%3D%22currentColor%22%20text-anchor%3D%22middle%22%3E%E6%89%93%E5%8D%B0%E9%94%99%E8%AF%AF%E6%97%A5%E5%BF%97%3C%2Ftext%3E%3Ctext%20x%3D%2283%22%20y%3D%22317%22%20font-size%3D%2210%22%20fill%3D%22currentColor%22%20text-anchor%3D%22middle%22%3E%E7%BB%93%E6%9D%9F%20select%3C%2Ftext%3E%3Crect%20x%3D%22179%22%20y%3D%22287%22%20width%3D%22156%22%20height%3D%2240%22%20rx%3D%226%22%20fill%3D%22%2316a34a%22%20fill-opacity%3D%22.08%22%20stroke%3D%22%2316a34a%22%2F%3E%3Ctext%20x%3D%22257%22%20y%3D%22303%22%20font-size%3D%2211%22%20fill%3D%22currentColor%22%20text-anchor%3D%22middle%22%3Eserver.Shutdown(ctx)%3C%2Ftext%3E%3Ctext%20x%3D%22257%22%20y%3D%22317%22%20font-size%3D%2210%22%20fill%3D%22currentColor%22%20text-anchor%3D%22middle%22%3E%E6%9C%80%E5%A4%9A%E7%AD%89%E5%BE%85%2010%20%E7%A7%92%3C%2Ftext%3E%3Cpath%20d%3D%22M257%20327%20V341%22%20stroke%3D%22currentColor%22%20stroke-opacity%3D%22.5%22%2F%3E%3Ctext%20x%3D%22257%22%20y%3D%22355%22%20font-size%3D%2211%22%20fill%3D%22currentColor%22%20text-anchor%3D%22middle%22%3E%E5%A4%B1%E8%B4%A5%E5%88%99%E5%BC%BA%E5%88%B6%E5%85%B3%E9%97%AD%3C%2Ftext%3E%3C%2Fsvg%3E)

### 整体代码

1. 启动http 服务器

   ```go
   go func() {
       log.Printf("Server listening on %s", "httpAddr")
       serverErrrors <- server.ListenAndServe()
   }()
   
   shutdown := make(chan os.Signal, 1)
   ```

   使用`Goroutine` ,  因为`server.ListenAndServer()` 是一个阻塞方法, 如果不使用goroutine, 就会一直阻塞, 无法监听下面的监听信号退出的代码.

2. 监听操作系统信号

   ```go
   shutdown := make(chan os.Signal, 1)
   signal.Notify(shutdown, os.Interrupt, syscall.SIGTERM)
   ```

   将 os.Interrupt 和 syscall.SIGTERM  放入shutdown 的channel 中.

3. Context：设置关闭服务器的超时时间

   ```go
   ctx, cancel := context.WithTimeout(context.Background(), 10*time.second)
   defer cancel
   ```

4. Graceful Shutdown (优雅关闭)

   ```go
   // 优雅关闭, 并且使用前面定义的ctx 来限制等待时间
   if err := server.Shutdown(ctx); err != nil {
       // 如果没有优雅关闭, 调用server.Close() 进行关闭
       log.Printf("Could not stop the server gracefully, %v", err)
       server.Close()
   }
   ```

### 在**trip-service** 中实现graceful shutdown

```go
	// 1. 创建信号
	shutdown := make(chan os.Signal, 1)

	// 2. 监听信号
	signal.Notify(shutdown, os.Interrupt, syscall.SIGTERM)

	// 3. 阻塞等待退出信号
	select {
	case sig := <-shutdown:
		log.Printf("Trip service is shutting down %v", sig)
	}
```



## 35. WebSockets (The WebSocket API)

### backend 需要去寻找 driver



### driver 发送接单情况



## 36. Implementing WebSocket connections

1. 创建 `handleDriversWebSocket` 和`handleRidersWebSocket`

   ```go
   mux.HandleFunc("/ws/drivers", handleDriversWebSocket)
   mux.HandleFunc("/ws/riders", handleRidersWebSocket)
   ```

2.  get gorilla/websocket

   `go get -u github.com/gorilla/mux`

   使用`upgrader` 来升级`http` 连接 :

   ```go
   var upgrader = websocket.Upgrader{
   	CheckOrigin: func(r *http.Request) bool {
   		return true
   	},
   }
   ```

   ```go
   	conn, err := upgrader.Upgrade(w, r, nil)
   ```



## 37. Handling CORS

[CORS 链接](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS)

before http request.  

tell the browser that we allow options request.

So all option requests with the method options we want to allow them as well ad we want to set three.



代码实现CORS 中间件.

```go
func enableCORS(handler http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

		// allow prefight requests from the browser API
		if r.Method == "OPTIONS" {
			w.WriteHeader(http.StatusOK)
			return
		}

		handler(w, r)
	}
}
```

### 1. 函数作用

接收一个`http.HandleFunc` 作为参数, 返回一个`http.HandleFunc` 

### 2. 设置CORS Headers

```go
w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
```

设置Access-Control-Allow-Methods, 它告诉浏览器：

`服务器允许跨域请求使用哪些 HTTP Methods`

### 3. 跨域请求中允许携带哪些自定义 Request Headers

```go
Content-Type: application/json
Authorization: Bearer abc123
```



### 4. 处理Options 请求

```go
if r.Method == "OPTIONS" {
    w.WriteHeader(http.StatusOk)
    return
}
```

如果 `r.Method = "OPTIONS"` , 那么这时候options 是浏览器的预检请求, 并不执行真正的逻辑, 这时候只需要 `w.WriteHeader(http.StatusOk)`, 返回 OK 码.





## 38. gRPC Introduction

communicating with the trip service from the gateway via HTTP.

by gRPC

**question:** Why we move from http to gRPC  for these service to service communication.

- High-performance Remote Procedure Call (RPC)  // 高性能远程过程调用
- Define services and messages schemas in  a `proto` filses, and **code is generated** for both the service and the client
- Supports simple request/response and streaming RPCs, where servers can send a stream of messages to clients or vice versa.

原本使用http, 这样调用其他服务

```go
resp, err := http.Get("http://trip-service:8080/trip")
```

使用gRPC, 可以这样调用:

```go
resp, err := client.GetTrip(ctx, request)
```

步骤, 安装三个小工具

1. **安装 Protocol Buffers 编译器**

   `sudo pacman -S protobuf`

   protoc 是 Protocol Buffers 的编译器，用于将 .proto 文件转换成相应的编程语言代码。

2.  **安装 Go 的两个代码生成插件 **

   - `protoc-gen-go` : 生成 Go 数据结构及序列化代码
   - `protoc-gen-go-grpc` : 生成 gRPC Client 和 Server 接口代码



## 39. Protocol Buffer file generation process

`protoc` compiler

- generate type-safe Go code from our proto definitions
- Creates the necessary gRPC client and server code. -> We just need to consume and focus on implementing the business logic.
- Ensure consistency between services.
- Automates the code generation process.



## 40. Defining the Trip Proto

1. create a service

   ```go
   service TripService {
     rpc PreviewTrip(PreviewTripRequest) returns (PreviewTripResponse);
   }
   ```

   service: 定义一个gRPC 服务

   PreviewTrip: 方法名称

   PreviewTripRequest: 请求参数类型

   PreviewTripResponse: 返回参数类型

2. message

   ```go
   message PreviewTripRequest {
     string userID = 1;
     Coordinate startLocation = 2;
     Coordinate endLocation = 3;
   }
   ```

   这里的message, 类似于 go语言中的struct, 类似于:

   ```go
   type PreviewTripRequest struct {
       UserID string
       startLocation *Coordinate
       endLocation *Coordinate
   }
   ```

3.  repeated: 

   `  repeated Geometry geometry = 1;`  意味着 有一组geometry.

   ```go
   message Geometry { 
       repeated Coordinate coordinates = 1; 
   }
   ```

   这里出现了新的关键字`repeated` , 类似于 golang 中的`slice`, 



运行:

`make generate-proto` , 得到 

`shared/proto/trip` 文件夹下面的:

`trip.pb.go`  和`trip_grpc.pb.go` 



A question: 

if `api-gateway` 和 `trip-service` 是两个 不同的 repository, how do you share code from this definition to multiple repositories ?



one for gateway

trip

 shared
