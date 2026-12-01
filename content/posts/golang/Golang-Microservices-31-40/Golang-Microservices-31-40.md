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





## Gracefull shutdown

