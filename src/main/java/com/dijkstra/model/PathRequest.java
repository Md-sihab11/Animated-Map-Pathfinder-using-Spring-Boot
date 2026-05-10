package com.dijkstra.model;

/**
 * PathRequest is the data the frontend sends to the backend.
 *
 * When a user clicks "Find Shortest Path", the frontend sends:
 *   {
 *     "source": "Dhaka",
 *     "destination": "Cox's Bazar"
 *   }
 *
 * Spring Boot automatically converts this JSON into a PathRequest object.
 * This is called "deserialization" (JSON → Java object).
 */
public class PathRequest {

    // The starting city (e.g., "Dhaka")
    private String source;

    // The ending city (e.g., "Cox's Bazar")
    private String destination;

    // Default constructor (required by Spring for JSON deserialization)
    public PathRequest() {}

    // Convenience constructor
    public PathRequest(String source, String destination) {
        this.source = source;
        this.destination = destination;
    }

    // --- Getters and Setters ---

    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }

    public String getDestination() { return destination; }
    public void setDestination(String destination) { this.destination = destination; }

    @Override
    public String toString() {
        return "PathRequest{source='" + source + "', destination='" + destination + "'}";
    }
}
