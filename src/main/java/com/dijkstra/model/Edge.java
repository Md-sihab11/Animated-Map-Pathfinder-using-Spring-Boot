package com.dijkstra.model;

/**
 * Edge represents a weighted connection (road) between two cities.
 *
 * In graph theory, an "edge" connects two "nodes" (cities).
 * Each edge has a weight — here it's the distance in km.
 *
 * Example: Edge(Dhaka → Chittagong, weight=264) means
 * there's a road from Dhaka to Chittagong that is 264 km.
 */
public class Edge {

    // The destination city this edge points to
    private String destination;

    // The cost/weight of traveling this edge (distance in km)
    private int weight;

    // Constructor: creates a new edge with destination and weight
    public Edge(String destination, int weight) {
        this.destination = destination;
        this.weight = weight;
    }

    // --- Getters ---

    public String getDestination() {
        return destination;
    }

    public int getWeight() {
        return weight;
    }

    // --- Setters ---

    public void setDestination(String destination) {
        this.destination = destination;
    }

    public void setWeight(int weight) {
        this.weight = weight;
    }

    @Override
    public String toString() {
        return "Edge{destination='" + destination + "', weight=" + weight + "}";
    }
}
