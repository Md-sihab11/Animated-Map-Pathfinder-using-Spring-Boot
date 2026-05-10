package com.dijkstra;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Entry point for the Dijkstra Visualizer Spring Boot application.
 * @SpringBootApplication combines:
 *   - @Configuration: marks this as a config class
 *   - @EnableAutoConfiguration: enables Spring Boot auto-config
 *   - @ComponentScan: scans for Spring components in this package
 */
@SpringBootApplication
public class DijkstraVisualizerApplication {

    public static void main(String[] args) {
        SpringApplication.run(DijkstraVisualizerApplication.class, args);
        System.out.println("✅ Dijkstra Visualizer started at http://localhost:8080");
    }
}
