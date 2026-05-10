package com.dijkstra.controller;

import com.dijkstra.model.PathRequest;
import com.dijkstra.model.PathResponse;
import com.dijkstra.service.DijkstraService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

/**
 * PathController is the REST API layer.
 *
 * It listens for HTTP requests from the frontend and returns responses.
 *
 * @RestController  = handles HTTP requests + auto-converts to/from JSON
 * @RequestMapping  = all endpoints in this controller start with /api
 * @CrossOrigin     = allows frontend (on different port during dev) to call this
 *
 * ENDPOINTS:
 *   POST /api/shortest-path     → Run Dijkstra and return result
 *   GET  /api/graph             → Return graph data for visualization
 *   GET  /api/cities            → Return list of available cities
 */
@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*") // Allow all origins (for development)
public class PathController {

    // Spring auto-injects DijkstraService here (Dependency Injection)
    private final DijkstraService dijkstraService;

    // Constructor injection: Spring gives us a DijkstraService instance
    public PathController(DijkstraService dijkstraService) {
        this.dijkstraService = dijkstraService;
    }

    /**
     * POST /api/shortest-path
     *
     * Receives: { "source": "Dhaka", "destination": "Cox's Bazar" }
     * Returns:  PathResponse with shortest path, distance, and animation steps
     *
     * @RequestBody = Spring reads JSON from HTTP request body → Java object
     * ResponseEntity = lets us control HTTP status codes
     */
    @PostMapping("/shortest-path")
    public ResponseEntity<PathResponse> findShortestPath(
            @RequestBody PathRequest request) {

        System.out.println("📩 Request: " + request);

        // Delegate to service layer (business logic lives there, not here)
        PathResponse response = dijkstraService.findShortestPath(
            request.getSource(),
            request.getDestination()
        );

        System.out.println("📤 Response: " + response.getMessage());

        // Return HTTP 200 OK with the response body
        return ResponseEntity.ok(response);
    }

    /**
     * GET /api/graph
     *
     * Returns the full graph data so the frontend can draw nodes and edges.
     *
     * Response format:
     * {
     *   "cities": ["Dhaka", "Chittagong", ...],
     *   "edges": { "Dhaka": [{"destination":"Chittagong","weight":264}, ...] },
     *   "positions": { "Dhaka": [50, 45], ... }
     * }
     */
    @GetMapping("/graph")
    public ResponseEntity<Map<String, Object>> getGraph() {
        Map<String, Object> graphData = new HashMap<>();

        graphData.put("cities", dijkstraService.getCities());
        graphData.put("edges", dijkstraService.getGraph());
        graphData.put("positions", dijkstraService.getNodePositions());

        return ResponseEntity.ok(graphData);
    }

    /**
     * GET /api/cities
     *
     * Returns just the list of city names for the dropdowns.
     */
    @GetMapping("/cities")
    public ResponseEntity<List<String>> getCities() {
        List<String> cities = new ArrayList<>(dijkstraService.getCities());
        Collections.sort(cities); // Alphabetical order
        return ResponseEntity.ok(cities);
    }

    /**
     * GET /api/health
     *
     * Simple health check endpoint.
     */
    @GetMapping("/health")
    public ResponseEntity<Map<String, String>> health() {
        return ResponseEntity.ok(Map.of(
            "status", "UP",
            "message", "Dijkstra Visualizer API is running! 🚀"
        ));
    }
}
