package com.dijkstra.service;

import com.dijkstra.model.Edge;
import com.dijkstra.model.PathResponse;
import com.dijkstra.model.Step;
import org.springframework.stereotype.Service;

import java.util.*;

/**
 * DijkstraService contains the core Dijkstra Algorithm logic.
 *
 * HOW DIJKSTRA WORKS (beginner-friendly explanation):
 * -------------------------------------------------------
 * Imagine you're navigating from Dhaka to Cox's Bazar.
 * You have a map with roads (edges) and distances (weights).
 *
 * Dijkstra's algorithm asks:
 *   "What's the CHEAPEST way to reach every city from the start?"
 *
 * Step-by-step:
 *   1. Set distance to source = 0, all others = infinity (999999)
 *   2. Add source to a PriorityQueue (min-heap — smallest distance first)
 *   3. While queue is not empty:
 *       a. Pop the city with SMALLEST known distance
 *       b. For each neighbor of that city:
 *           - Calculate: newDist = currentDist + edgeWeight
 *           - If newDist < knownDist[neighbor]: UPDATE it! Add neighbor to queue.
 *   4. When we pop the destination, we're done!
 *
 * WHY PRIORITYQUEUE?
 * It ensures we always process the CLOSEST unvisited city next.
 * This greedy choice guarantees the optimal solution.
 *
 * TIME COMPLEXITY: O((V + E) log V)
 *   V = number of cities, E = number of roads
 */
@Service
public class DijkstraService {

    /**
     * The graph: adjacency list representation.
     * Key   = city name (e.g., "Dhaka")
     * Value = list of edges from that city
     *
     * Example:
     *   "Dhaka" -> [Edge("Comilla", 100), Edge("Mymensingh", 115)]
     */
    private final Map<String, List<Edge>> graph = new HashMap<>();

    /**
     * Node positions for the frontend visualization.
     * Key   = city name
     * Value = [x%, y%] percentage positions on the canvas
     */
    private final Map<String, int[]> nodePositions = new HashMap<>();

    /**
     * Constructor: Initialize the graph with Bangladesh cities.
     * This is called ONCE when Spring Boot starts.
     *
     * We model real approximate road distances between major cities.
     */
    public DijkstraService() {
        buildGraph();
    }

    /**
     * Build the graph with cities (nodes) and roads (edges).
     * All edges are UNDIRECTED (you can travel both ways).
     * Distances are approximate km values.
     */
    private void buildGraph() {
        // Add all cities as nodes (even if no edges yet)
        String[] cities = {
            "Dhaka", "Chittagong", "Sylhet", "Rajshahi",
            "Khulna", "Barisal", "Comilla", "Mymensingh",
            "Rangpur", "Cox's Bazar"
        };

        for (String city : cities) {
            graph.put(city, new ArrayList<>());
        }

        // Add undirected edges (roads) with approximate distances in km
        addEdge("Dhaka",      "Chittagong",  264);
        addEdge("Dhaka",      "Comilla",     100);
        addEdge("Dhaka",      "Mymensingh",  115);
        addEdge("Dhaka",      "Rajshahi",    254);
        addEdge("Dhaka",      "Khulna",      280);
        addEdge("Dhaka",      "Barisal",     190);
        addEdge("Dhaka",      "Sylhet",      244);
        addEdge("Chittagong", "Comilla",     167);
        addEdge("Chittagong", "Cox's Bazar", 152);
        addEdge("Comilla",    "Sylhet",      174);
        addEdge("Sylhet",     "Mymensingh",  175);
        addEdge("Mymensingh", "Rangpur",     210);
        addEdge("Rajshahi",   "Khulna",      173);
        addEdge("Rajshahi",   "Rangpur",     105);
        addEdge("Khulna",     "Barisal",     90);
        addEdge("Barisal",    "Chittagong",  200);

        // Set visual positions for nodes on the frontend canvas
        // Format: {x%, y%} — percentage of canvas width/height
        nodePositions.put("Dhaka",       new int[]{50, 45});
        nodePositions.put("Chittagong",  new int[]{78, 62});
        nodePositions.put("Sylhet",      new int[]{75, 30});
        nodePositions.put("Rajshahi",    new int[]{22, 38});
        nodePositions.put("Khulna",      new int[]{25, 65});
        nodePositions.put("Barisal",     new int[]{48, 70});
        nodePositions.put("Comilla",     new int[]{65, 52});
        nodePositions.put("Mymensingh",  new int[]{52, 28});
        nodePositions.put("Rangpur",     new int[]{30, 18});
        nodePositions.put("Cox's Bazar", new int[]{82, 78});
    }

    /**
     * Helper: Add an undirected edge between two cities.
     * "Undirected" means you can go BOTH ways.
     *
     * @param from   Starting city
     * @param to     Destination city
     * @param weight Distance in km
     */
    private void addEdge(String from, String to, int weight) {
        // Add edge from → to
        graph.get(from).add(new Edge(to, weight));
        // Add edge to → from (undirected: bidirectional)
        graph.get(to).add(new Edge(from, weight));
    }

    /**
     * Main method: Run Dijkstra's algorithm and return results.
     *
     * @param source      The starting city
     * @param destination The target city
     * @return PathResponse containing path, distance, and animation steps
     */
    public PathResponse findShortestPath(String source, String destination) {

        // ---- INPUT VALIDATION ----
        if (!graph.containsKey(source)) {
            return new PathResponse(
                Collections.emptyList(), 0, Collections.emptyList(),
                false, "❌ Source city '" + source + "' not found in graph."
            );
        }
        if (!graph.containsKey(destination)) {
            return new PathResponse(
                Collections.emptyList(), 0, Collections.emptyList(),
                false, "❌ Destination city '" + destination + "' not found in graph."
            );
        }
        if (source.equals(destination)) {
            return new PathResponse(
                List.of(source), 0, Collections.emptyList(),
                true, "✅ Source and destination are the same city."
            );
        }

        // ---- INITIALIZE DATA STRUCTURES ----

        // distances[city] = best known distance from source to city
        // Start with "infinity" (Integer.MAX_VALUE / 2 to avoid overflow)
        Map<String, Integer> distances = new HashMap<>();
        for (String city : graph.keySet()) {
            distances.put(city, Integer.MAX_VALUE / 2); // "infinity"
        }
        distances.put(source, 0); // Distance to source itself = 0

        // previous[city] = which city we came from to reach city optimally
        // Used to reconstruct the path at the end
        Map<String, String> previous = new HashMap<>();

        // visited = cities we've already finalized (popped from queue)
        Set<String> visited = new HashSet<>();

        // PriorityQueue: always gives us the city with SMALLEST distance
        // int[] = [distance, cityIndex] — but we use a custom comparator
        // We store String[] = {distance, cityName}
        // Sorted by distance (ascending)
        PriorityQueue<int[]> pq = new PriorityQueue<>(
            Comparator.comparingInt(a -> a[0])
        );

        // Map city names to indices for the PQ (we store index, not string)
        // For simplicity, we'll use a PQ of int[] {distance, hashCode}
        // and track city names separately

        // Better approach: PQ of Object[] {distance, cityName}
        PriorityQueue<Object[]> priorityQueue = new PriorityQueue<>(
            Comparator.comparingInt(a -> (int) a[0])
        );

        // Add source city with distance 0
        priorityQueue.offer(new Object[]{0, source});

        // List to record all algorithm steps (for animation)
        List<Step> steps = new ArrayList<>();

        // ---- DIJKSTRA MAIN LOOP ----
        while (!priorityQueue.isEmpty()) {

            // Step 1: Pop the city with the SMALLEST known distance
            Object[] current = priorityQueue.poll();
            int currentDist = (int) current[0];
            String currentCity = (String) current[1];

            // If we've already finalized this city, skip it
            // (This can happen if a city was added to PQ multiple times)
            if (visited.contains(currentCity)) continue;

            // Mark this city as visited (finalized)
            visited.add(currentCity);

            // Record a VISIT step for animation
            steps.add(new Step(
                "VISIT",
                currentCity,
                null,
                currentDist,
                "🔍 Visiting " + currentCity + " (distance: " + currentDist + " km)",
                getPriorityQueueSnapshot(priorityQueue),
                new HashMap<>(distances)
            ));

            // If we've reached the destination, we can stop early!
            if (currentCity.equals(destination)) break;

            // Step 2: Explore all neighbors of currentCity
            List<Edge> neighbors = graph.get(currentCity);
            for (Edge edge : neighbors) {

                String neighbor = edge.getDestination();
                int edgeWeight = edge.getWeight();

                // Skip already-finalized neighbors
                if (visited.contains(neighbor)) continue;

                // Calculate potential new distance through currentCity
                int newDist = currentDist + edgeWeight;

                // Record a NEIGHBOR step
                steps.add(new Step(
                    "NEIGHBOR",
                    currentCity,
                    neighbor,
                    newDist,
                    "👀 Checking edge " + currentCity + " → " + neighbor +
                    " (weight: " + edgeWeight + " km, total: " + newDist + " km)",
                    getPriorityQueueSnapshot(priorityQueue),
                    new HashMap<>(distances)
                ));

                // Step 3: Is this new path SHORTER than what we knew?
                if (newDist < distances.get(neighbor)) {
                    // YES! Update the shortest distance
                    distances.put(neighbor, newDist);
                    previous.put(neighbor, currentCity); // Remember the path

                    // Add neighbor to PQ with updated distance
                    priorityQueue.offer(new Object[]{newDist, neighbor});

                    // Record an UPDATE step
                    steps.add(new Step(
                        "UPDATE",
                        currentCity,
                        neighbor,
                        newDist,
                        "✅ Updated " + neighbor + ": new shortest = " + newDist + " km",
                        getPriorityQueueSnapshot(priorityQueue),
                        new HashMap<>(distances)
                    ));
                } else {
                    // NO, current path is not better. Skip.
                    steps.add(new Step(
                        "SKIP",
                        currentCity,
                        neighbor,
                        newDist,
                        "⏭ Skipping " + neighbor + ": existing " +
                        distances.get(neighbor) + " km ≤ new " + newDist + " km",
                        getPriorityQueueSnapshot(priorityQueue),
                        new HashMap<>(distances)
                    ));
                }
            }
        }

        // ---- RECONSTRUCT THE SHORTEST PATH ----
        List<String> path = reconstructPath(previous, source, destination);
        int totalDistance = distances.get(destination);

        // Check if a path was actually found
        boolean found = totalDistance < Integer.MAX_VALUE / 2;

        // Add a DONE step
        steps.add(new Step(
            "DONE",
            destination,
            null,
            found ? totalDistance : -1,
            found
                ? "🏁 Done! Shortest path: " + String.join(" → ", path) +
                  " | Total: " + totalDistance + " km"
                : "❌ No path found from " + source + " to " + destination,
            Collections.emptyList(),
            new HashMap<>(distances)
        ));

        return new PathResponse(
            path,
            found ? totalDistance : 0,
            steps,
            found,
            found
                ? "✅ Shortest path found: " + totalDistance + " km"
                : "❌ No path exists between " + source + " and " + destination
        );
    }

    /**
     * Reconstruct the path by tracing backwards from destination to source.
     *
     * We use the `previous` map which records:
     *   "I reached city X by coming from city Y"
     *
     * So we start at destination and keep looking up previous[city]
     * until we reach source.
     *
     * Then we reverse the list (since we built it backwards).
     */
    private List<String> reconstructPath(Map<String, String> previous,
                                          String source, String destination) {
        List<String> path = new ArrayList<>();
        String current = destination;

        // Trace back from destination to source
        while (current != null) {
            path.add(current);
            current = previous.get(current); // Move to the previous city
        }

        // If last city is not source, path is broken (disconnected graph)
        if (path.isEmpty() || !path.get(path.size() - 1).equals(source)) {
            return Collections.emptyList();
        }

        // Reverse: we built it destination→source, but we want source→destination
        Collections.reverse(path);
        return path;
    }

    /**
     * Create a snapshot of the PriorityQueue for visualization.
     * We convert each entry to a readable string like "Chittagong(264)"
     *
     * Note: We copy the PQ first so we don't consume the original!
     */
    private List<String> getPriorityQueueSnapshot(PriorityQueue<Object[]> pq) {
        List<String> snapshot = new ArrayList<>();

        // Convert PQ to a sorted list (copy, don't modify original)
        List<Object[]> copy = new ArrayList<>(pq);
        copy.sort(Comparator.comparingInt(a -> (int) a[0]));

        for (Object[] entry : copy) {
            int dist = (int) entry[0];
            String city = (String) entry[1];
            snapshot.add(city + "(" + dist + ")");
        }

        return snapshot;
    }

    /**
     * Return all cities in the graph (for frontend to know available nodes).
     */
    public Set<String> getCities() {
        return graph.keySet();
    }

    /**
     * Return the graph data (edges) for frontend visualization.
     * The frontend uses this to DRAW all the nodes and edges.
     */
    public Map<String, List<Edge>> getGraph() {
        return graph;
    }

    /**
     * Return node positions for the frontend canvas.
     */
    public Map<String, int[]> getNodePositions() {
        return nodePositions;
    }
}
