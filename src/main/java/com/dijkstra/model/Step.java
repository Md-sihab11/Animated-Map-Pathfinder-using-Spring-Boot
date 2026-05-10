package com.dijkstra.model;

import java.util.List;
import java.util.Map;

/**
 * Step represents a single moment in the Dijkstra algorithm execution.
 *
 * The frontend will receive a LIST of Steps and animate them one by one.
 * Think of it like a "snapshot" of what's happening at each stage.
 *
 * There are multiple step types:
 *   - "VISIT"     : We are now visiting a city (popped from priority queue)
 *   - "NEIGHBOR"  : We are checking a neighbor of the current city
 *   - "UPDATE"    : We found a shorter path! Updating distance
 *   - "SKIP"      : This neighbor already has a shorter distance, skip
 *   - "DONE"      : Algorithm is complete
 */
public class Step {

    // Type of step: VISIT, NEIGHBOR, UPDATE, SKIP, DONE
    private String type;

    // The city we are currently processing (the "current node")
    private String currentNode;

    // The neighbor city we are examining (null if not applicable)
    private String neighborNode;

    // The distance to the neighbor we just calculated
    private int newDistance;

    // Human-readable explanation of what's happening
    private String message;

    // A snapshot of the priority queue at this moment
    // Format: list of "City(distance)" strings
    private List<String> priorityQueueState;

    // Current shortest distances known to all cities
    // Format: { "Dhaka": 0, "Chittagong": 264, "Sylhet": 999999 }
    private Map<String, Integer> distances;

    // --- Constructor ---

    public Step(String type, String currentNode, String neighborNode,
                int newDistance, String message,
                List<String> priorityQueueState, Map<String, Integer> distances) {
        this.type = type;
        this.currentNode = currentNode;
        this.neighborNode = neighborNode;
        this.newDistance = newDistance;
        this.message = message;
        this.priorityQueueState = priorityQueueState;
        this.distances = distances;
    }

    // --- Getters and Setters ---

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public String getCurrentNode() { return currentNode; }
    public void setCurrentNode(String currentNode) { this.currentNode = currentNode; }

    public String getNeighborNode() { return neighborNode; }
    public void setNeighborNode(String neighborNode) { this.neighborNode = neighborNode; }

    public int getNewDistance() { return newDistance; }
    public void setNewDistance(int newDistance) { this.newDistance = newDistance; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public List<String> getPriorityQueueState() { return priorityQueueState; }
    public void setPriorityQueueState(List<String> priorityQueueState) {
        this.priorityQueueState = priorityQueueState;
    }

    public Map<String, Integer> getDistances() { return distances; }
    public void setDistances(Map<String, Integer> distances) { this.distances = distances; }
}
