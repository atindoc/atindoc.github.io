---
title: "Golang Microsevices: 21-30"
date: "2026-11-29T13:10:57+08:00"
draft: false
url: "/posts/golang/Golang-Microsevices-21-40/"
categories: ["golang"]
tags: ["golang", "microservices"]
summary: ""
cover:
  image: "cover.png"
  alt: "Golang Microsevices: 21-40 封面"
---

# Golang Microservices: 21-30



## 22. Mac-Linux Setup



## 23. Structuring a Microservice project

1. clone 仓库

   `git clone https://github.com/atindoc/microservices-go-starter.git `



**servicies:** where all of the servicices code is going to live.

**shared:** where you can import reuseable code

​	contracts: 

**util:** 



## 24. Theory: Clean Architecture & Repository

- Transport: 
- Service
- Storage



Repository Pattern



1. Data Access -> Repository

   ```go
   type UserRepository interface {
       GetByID(id int) (*User, error)
       Create(user *User) error
       Update(user *User) error
       Delete(id int) error
   }
   ```

   

2. Business Logic -> Service

   ```go
   type UserService struct{
   }
       repo UserRepository
   }
   ```

   

3. SQL

   ```go
   type SQLUserRepository struct {
       db *sql.DB // sql driver
   }
   
   func (r *SQLUserRepository) GetByID(id int) (*User, error) {
       // Implementation using r.db to query the SQL database.
   }
   
   func (r *SQLUserRepository) Create(user *User) error {
       // Implementation to insert a new user into  the database.
   }
   
   func (r *SQLUserRepository) Update(user *User) error {
       // Implementation to update the user record.
   }
   
   func (r *SQLUserRepository) Delete(id int) errror {
       // Implementation to delete the user record.
   }
   ```

   

4. NewUserService creates a new UserService with the given repository

   ```go
   func NewUserService(repo UserRepository)
   *UserService {
       return &UserService{repo: repo}
   }
   
   // RegisterUser contains business logic 
   func (s *UserService) RegisterUser(name string) (*User, error) {
       if name == "" {
           return nil, errors.New("name cannot be empty")
       }
       
       // Create a new user entity.
       user := &User{Name: name}
       
       // Delegate the creation to the repository.
       if err := s.repo.Create(user); err != nil {
           return nil, err
       }
       // Additional business logic can be added here.
       // such as sending a welcome email or logging the event.
       fmt.Println("User registered sucess")
   }
   ```



**总结**

http -> service -> sql 

UserService -> UserRepository



## 25. Layered Architecture

- 用tools 创建一个trip-service
- **cmd:** used in go to have the executables or to have the entry points of the program.
  - 通常 **cmd/api** or **cmd/cli** 

- 清除 Tiltfile 里面的*Trip Service* 的注释

​	`services/trip-service/cmd/main.go` 可以看到, 这里的 `main.go` 的入口是 `cmd`.

- **internal:** All of the functions we're going to call are going to come from the internal, and internal has other folders.
  1. *domain:* where to define interfaces and business related entities.
  2. *infrastructure:*  repository / gRPC handlers / RabbitMQ handlers
  3. *package:* types can be shared between other services and other models.

- **shared:** 



## 26. Repository Pattern

1. **domain/trip.go:** 计算不同距离的fare.

   ```go
   // RideFareModel, 表示用户获得的一次打车报价
   type RideFareModel struct {
   	ID                primitive.ObjectID  // MongoDB 对象ID
   	UserID            string  // 用户ID
   	PackageSlug       string  // ex: van, luxury, sedan 车型
   	TotalPriceInCents float64  // 报价金额, 以分为单位  
   	ExpiresAt         time.Time  // 报价过期时间
   }
   
   // 代表一个实际创建的行程 
   type TripModel struct {
   	ID       primitive.ObjectID  
   	UserID   string
   	Status   string  
   	RideFare RideFareModel
   }
   
   type TripRepository interface {
   	CreateTrip(  
           ctx context.Context,  // ctx, 控制生命周期的超时和取消
           trip *TripModel  // 放置一个TripModel
       ) (*TripModel, error)
   }
   
   type TripService interface {
   	CreateTrip(
           ctx context.Context, 
           fare *RideFareModel  // 此处接受RideFareModel
       ) (*TripModel, error)
   }
   ```

   

   解释: 

   *primitive.ObjectID:* 声明一个MongoDB 的主键类型.

   *TripMode 的Stauts:* 显示当前订单的行程状态, 有`pending, accepted, arriving ...`

   ### 问题:

   1. **为什么 Service 接收的是 RideFareModel，而 Repository 接收的是 TripModel？**

      > 因为用户只有一个报价，需要通过 Service 将报价转换成真正的行程，然后才能交给 Repository 保存.

   2. **Dependendy Injection (依赖注入)**

      ```go
      type tripService struct {
          repo TripRepository
      }
      ```

      这里有`tripService` , 但是它只有一个`repo` 接口, 而不是具体的repo类型, Service 不负责创建 Repository，而是通过构造函数从外部接收 Repository。



2. **inmem.go:** MongoDB implementation for the repository

   

   ```go
   func createTrip(ctx context.Context, trip *domain.TripModel) (*domain.TripModel, error) {
   }
   ```

    这里 `func createTrip` 有两个返回值, 分别是 `*domain.TripModel` 和 `error` , 这里Golang的**多返回值** 设计, 非常常见的就是, 同时返回业务的执行结果和 错误信息,如

   ```go
   func doSomething() (result, error)
   ```

   ### 问题:

   1. **error 在 Golang 中是什么？**

      > Go 的 error 本质上是一个普通的接口类型值, 发生错误时，函数不会因为返回 error 而自动抛出异常，需要调用者主动判断和处理错误.

   2. **method sigrature** ()

      ```go
      func (r *inmemRepository) createTrip(ctx context.Context, trip *domain.TripModel) (*domain.TripModel, error) {
      }
      ```

      这里的`(r *inmemRepository)` 是Go语言中的 **Receiver (方法接受者)**, 表示createTrip 是属于 inmemRepository 类型的一个方法（Method），而不是一个独立的函数（Function). 类似于Java中的 `this` 和 Python 中的 `self`. 

   3. **createTrip()的实现**

      ```go
      	r.trips[trip.ID.Hex()] = trip  // Hex() 将字节转换为16 进制的字符串
      ```

      这里做了一个kv 映射, 把`trip.ID.Hex()` 当作key, 指向`domain.TripModel` .

   

   3. **service.go**

   ```go
   func (s *service) CreateTrip(ctx context.Context, fare *domain.RideFareModel) (*domain.TripModel, error) {
   	t := &domain.TripModel{
   		ID: primitive.NewObjectID(),
   	}
   
   	return s.repo.CreateTrip(ctx, t)
   }
   ```

   这里整理一下:

   1. `TripModel:`  类型 `struct` , 定义了Trip 的ID, UseId, Status, RideFareModel ... 信息

   2. `TripRepository:` 类型 `interface` , 实现了TripRepository 的一些方法, 包括CreateTrip

   3. `TripService:` 类型 `interface` , Trip 的Service 层, 接收 RideFareModel , 返回 TripModel.

   4. Service 层: 主要作用, 创建一个新的 TripModel 对象，为它生成唯一 ID，根据输入的RideFareModel 创建一个 TripModel. 

   5. 具体实现:

      `InmemRepository` 实现了 `TripRepository` 的CreateTrip 的方法,是存储的具体实现,所以说

      `svc := service.NewService(inmemRepo)` , 这里svc 直接可以使用inmemRepo 来建立初始化一个service.

      

   4. 最后, 使用`Sleeep` to keep listening or keep the program running for now.

   ```go
   for {
       time.Sleep(time.Second)
   }
   ```

   

## 27. Why Kubernetes and Tilt

**Tilt:** 

- Centralized services logs.
- Local code live sync



**Kubernetes:**

- Auto-scaling
- Load balancing
- Self healing



## 29. Role of the API Gateway

   

|  Trip Service   |             |
| :-------------: | :---------: |
| Driver Service  | Api Gateway |
| Payment Service |             |

**Api-gateway:** manage all of the other services from the outside world. 

- We don't want to expose our internal services to the outside world.



**Things to worry about:**

- Increased response time due to the additional network hop through the Api gateway
- Call aggregation: you can call different service.
- 3rd party vendors ? See if they are worthy or not.



## 30. Implementing an HTTP Server



1. Create first handler or endpoint.

   

2.  `http.go` to save so that we import everything from at HTTP

   

3. `types.go`  a simple struct to hold the types that the front end is going to send on.



4. `json.go`  create a `json.NewEncoder(w)` 写入`w` 中.

   ```go
   func writeJSON(w http.ResponseWriter, status int, data any) error {
       // 设置响应头的数据为 "application/json"
   	w.Header().Set("Content-Type", "application/json")
   	w.WriteHeader(status)
   	return json.NewEncoder(w).Encode(data)
   }
   ```

   

















