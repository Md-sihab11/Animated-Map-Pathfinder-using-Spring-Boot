package com.dijkstra.model;

import java.util.List;

/**
 * PathResponse is the complete result returned from the backend to frontend.
 *
 * After Dijkstra runs, the backend returns:
 *   {
 *     "shortestPath": ["Dhaka", "Comilla", "Chittagong"],
 *     "totalDistance": 264,
 *     "steps": [ ...list of Step objects... ],
 *     "found": true,
 *     "message": "Shortest path found!"
 *   }
 *
 * Spring Boot automatically converts this Java object to JSON.
 * This is called "serialization" (Java object → JSON).
 */
public class PathResponse {

    // The ordered list of cities forming the shortest path
    // e.g., ["Dhaka", "Comilla", "Chittagong"]
    private List<String> shortestPath;

    // Total distance of the shortest path in km
    private int totalDistance;

    // All the algorithm steps for frontend animation
    private List<Step> steps;

    // Whether a path was successfully found
    private boolean found;

    // A status/error message
    private String message;

    // --- Constructor ---

    public PathResponse(List<String> shortestPath, int totalDistance,
                        List<Step> steps, boolean found, String message) {
        this.shortestPath = shortestPath;
        this.totalDistance = totalDistance;
        this.steps = steps;
        this.found = found;
        this.message = message;
    }

    // --- Getters and Setters ---

    public List<String> getShortestPath() { return shortestPath; }
    public void setShortestPath(List<String> shortestPath) { this.shortestPath = shortestPath; }

    public int getTotalDistance() { return totalDistance; }
    public void setTotalDistance(int totalDistance) { this.totalDistance = totalDistance; }

    public List<Step> getSteps() { return steps; }
    public void setSteps(List<Step> steps) { this.steps = steps; }

    public boolean isFound() { return found; }
    public void setFound(boolean found) { this.found = found; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
}
