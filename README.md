# 🗺️ Dijkstra Pathfinder Visualizer

> An animated **Dijkstra Algorithm Visualizer** built with **Java Spring Boot** + **Vanilla HTML/CSS/JS** — like a mini Google Maps for educational purposes. Features real Bangladesh city routes!

---

## 📁 Project Structure

```
dijkstra-visualizer/
├── pom.xml                          ← Maven dependencies
└── src/main/
    ├── java/com/dijkstra/
    │   ├── DijkstraVisualizerApplication.java   ← App entry point
    │   ├── controller/
    │   │   └── PathController.java              ← REST API endpoints
    │   ├── service/
    │   │   └── DijkstraService.java             ← Core Dijkstra algorithm
    │   └── model/
    │       ├── Edge.java                        ← Weighted graph edge
    │       ├── Step.java                        ← One animation step
    │       ├── PathRequest.java                 ← API request body
    │       └── PathResponse.java                ← API response body
    └── resources/
        ├── application.properties               ← Server config
        └── static/                              ← Frontend (served by Spring Boot)
            ├── index.html
            ├── style.css
            └── script.js
```

---

## 🚀 Setup & Run Locally

### Prerequisites

| Tool | Version | Download |
|------|---------|----------|
| Java JDK | 17+ | https://adoptium.net |
| Maven | 3.8+ | https://maven.apache.org (or use `./mvnw`) |

### Steps

```bash
# 1. Clone or unzip the project
cd dijkstra-visualizer

# 2. Build the project
mvn clean package -DskipTests

# 3. Run it
mvn spring-boot:run
# OR run the jar:
java -jar target/dijkstra-visualizer-1.0.0.jar

# 4. Open in browser
# http://localhost:8080
```

---

## 🔌 REST API Endpoints

| Method | URL | Description |
|--------|-----|-------------|
| `GET`  | `/api/health` | Health check |
| `GET`  | `/api/cities` | List of all cities |
| `GET`  | `/api/graph`  | Full graph (cities, edges, positions) |
| `POST` | `/api/shortest-path` | Run Dijkstra, return steps + path |

### Example Request

```bash
curl -X POST http://localhost:8080/api/shortest-path \
  -H "Content-Type: application/json" \
  -d '{"source": "Dhaka", "destination": "Cox'\''s Bazar"}'
```

### Example Response

```json
{
  "shortestPath": ["Dhaka", "Chittagong", "Cox's Bazar"],
  "totalDistance": 416,
  "found": true,
  "message": "✅ Shortest path found: 416 km",
  "steps": [
    {
      "type": "VISIT",
      "currentNode": "Dhaka",
      "neighborNode": null,
      "newDistance": 0,
      "message": "🔍 Visiting Dhaka (distance: 0 km)",
      "priorityQueueState": ["Chittagong(264)", "Comilla(100)"],
      "distances": { "Dhaka": 0, "Chittagong": 264, ... }
    },
    ...
  ]
}
```

---

## 🧠 How It Works

### 1. Dijkstra's Algorithm

```
Initialize: dist[source] = 0, dist[all others] = ∞
Add source to PriorityQueue

While PQ is not empty:
  current = PQ.poll()  ← City with SMALLEST distance
  If current == destination → DONE!
  
  For each neighbor of current:
    newDist = dist[current] + edgeWeight
    If newDist < dist[neighbor]:
      dist[neighbor] = newDist        ← RELAX the edge
      previous[neighbor] = current    ← Track path
      PQ.add(neighbor, newDist)

Reconstruct path: trace previous[] from dest → source → reverse
```

### 2. PriorityQueue (Min-Heap)

Java's `PriorityQueue<Object[]>` sorted by distance:
- `poll()` → always returns the city with **smallest distance** → O(log n)
- `offer()` → insert a new entry → O(log n)
- Guarantees **greedy optimality**: we always finalize the nearest city first

### 3. Frontend Animation

```
Frontend → POST /api/shortest-path → Backend
Backend  → Runs Dijkstra, records every step
         → Returns JSON with all steps
Frontend → Receives all steps at once
         → Plays them back one-by-one with setTimeout delay
         → Each step: highlights nodes/edges, updates PQ panel, updates distances
```

### 4. Frontend ↔ Backend Communication

```
fetch('/api/shortest-path', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ source: "Dhaka", destination: "Cox's Bazar" })
})
.then(res => res.json())
.then(data => animateSteps(data.steps, ...))
```

### 5. Graph Traversal (Adjacency List)

```java
Map<String, List<Edge>> graph = {
  "Dhaka":     [Edge("Chittagong", 264), Edge("Comilla", 100), ...],
  "Chittagong": [Edge("Dhaka", 264), Edge("Cox's Bazar", 152), ...],
  ...
}
```

---

## 🔧 GitHub Push Instructions

```bash
# 1. Initialize git repo
cd dijkstra-visualizer
git init

# 2. Add all files
git add .

# 3. First commit
git commit -m "feat: Dijkstra Visualizer with Spring Boot + animated frontend"

# 4. Create repo on GitHub (github.com → New repository)
# Then connect and push:
git remote add origin https://github.com/YOUR_USERNAME/dijkstra-visualizer.git
git branch -M main
git push -u origin main
```

---

## 🗺️ City Graph (Bangladesh)

10 cities with real approximate road distances:

```
Dhaka ←→ Chittagong  (264 km)
Dhaka ←→ Comilla     (100 km)
Dhaka ←→ Mymensingh  (115 km)
Dhaka ←→ Rajshahi    (254 km)
Dhaka ←→ Khulna      (280 km)
Dhaka ←→ Barisal     (190 km)
Dhaka ←→ Sylhet      (244 km)
Chittagong ←→ Cox's Bazar (152 km)
Rajshahi   ←→ Rangpur     (105 km)
... (16 edges total)
```

---

## ⚡ Dependencies (pom.xml)

```xml
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-web</artifactId>
</dependency>
```

That's it! No external DB, no Lombok, no extra libraries. Pure Spring Boot.

---

## 🎨 Tech Stack

| Layer | Tech |
|-------|------|
| Backend | Java 17, Spring Boot 3.2 |
| Algorithm | Dijkstra + PriorityQueue |
| API | REST (JSON) |
| Frontend | HTML5, CSS3, Vanilla JS |
| Fonts | Syne + JetBrains Mono |
| Styling | CSS Variables, Flexbox/Grid, Keyframe Animations |
