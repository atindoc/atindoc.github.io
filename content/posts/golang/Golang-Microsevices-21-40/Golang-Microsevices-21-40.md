---
title: "Golang Microsevices: 21-40"
date: "2026-11-29T13:10:57+08:00"
draft: false
url: "/posts/golang/Golang-Microsevices-21-40/"
categories: ["golang"]
tags: ["golang", "microsevicies"]
summary: ""
cover:
  image: "cover.png"
  alt: "Golang Microsevices: 21-40 封面"
---

# Golang Microsevices: 21-40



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



### 总结:

http -> service -> sql 

UserService -> UserRepository



## 25. Layered Architecture

