/**
 * ============================================================
 * DIJKSTRA VISUALIZER — SCRIPT.JS
 *
 * This file handles:
 *  1. Fetching graph data from the Spring Boot backend
 *  2. Drawing nodes and edges on the canvas (SVG + HTML)
 *  3. Sending the path request to the backend
 *  4. Animating the algorithm steps one by one
 *  5. Updating the Priority Queue panel in real time
 *  6. Showing the final shortest path
 * ============================================================
 */

// ============================================================
// STATE: All application state in one place
// ============================================================
const state = {
  graphData: null,       // { cities, edges, positions } from backend
  steps: [],             // Array of Step objects from backend
  currentStepIndex: 0,   // Which step we're animating
  animationDelay: 800,   // ms between each step (controlled by speed buttons)
  animating: false,      // Is animation currently running?
  sourceCity: null,
  destCity: null,
  animationTimer: null,  // setTimeout reference for cancelling
};

// ============================================================
// DOM REFERENCES: Get all the elements we need
// ============================================================
const sourceSelect   = document.getElementById('source-select');
const destSelect     = document.getElementById('dest-select');
const runBtn         = document.getElementById('run-btn');
const resetBtn       = document.getElementById('reset-btn');
const swapBtn        = document.getElementById('swap-btn');
const resultCard     = document.getElementById('result-card');
const resultPath     = document.getElementById('result-path');
const resultDistance = document.getElementById('result-distance');
const pqContainer    = document.getElementById('pq-container');
const stepLog        = document.getElementById('step-log');
const loadingOverlay = document.getElementById('loading-overlay');
const nodesContainer = document.getElementById('nodes-container');
const edgesSvg       = document.getElementById('edges-svg');
const distancesGrid  = document.getElementById('distances-grid');
const canvasWrapper  = document.getElementById('canvas-wrapper');

// ============================================================
// INITIALIZATION: Load graph data when page loads
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  loadGraphData();
  setupEventListeners();
});

/**
 * Fetch graph data from the backend API.
 * GET /api/graph → { cities, edges, positions }
 */
async function loadGraphData() {
  try {
    const response = await fetch('/api/graph');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    state.graphData = data;

    // Populate city dropdowns
    populateSelects(data.cities);

    // Draw the graph visually
    drawGraph(data);

    console.log('✅ Graph loaded:', Object.keys(data.edges).length, 'cities');
  } catch (err) {
    console.error('❌ Failed to load graph:', err);
    showError('Could not connect to the backend. Make sure Spring Boot is running on port 8080.');
  }
}

/**
 * Populate the source and destination dropdowns with city names.
 */
function populateSelects(cities) {
  // Sort cities alphabetically
  const sorted = [...cities].sort();

  [sourceSelect, destSelect].forEach(select => {
    // Keep the first placeholder option
    select.innerHTML = '<option value="">Select city…</option>';

    sorted.forEach(city => {
      const opt = document.createElement('option');
      opt.value = city;
      opt.textContent = city;
      select.appendChild(opt);
    });
  });

  // Set some default values to make it easy to try
  sourceSelect.value = 'Dhaka';
  destSelect.value = "Cox's Bazar";
}

// ============================================================
// GRAPH DRAWING: Render nodes and edges on the canvas
// ============================================================

/**
 * Draw the entire graph: edges first (SVG), then nodes (HTML divs).
 * We draw edges first so nodes appear on top.
 */
function drawGraph(data) {
  // Clear any previous drawings
  edgesSvg.innerHTML = '';
  nodesContainer.innerHTML = '';

  const { edges, positions } = data;

  // We need the canvas dimensions to convert percentage positions to pixels
  // We use a ResizeObserver to handle responsive canvas
  drawEdges(edges, positions);
  drawNodes(positions, edges);
}

/**
 * Draw all edges as SVG lines with weight labels.
 */
function drawEdges(edges, positions) {
  // Track drawn edges to avoid duplicates (graph is undirected)
  const drawn = new Set();

  Object.entries(edges).forEach(([city, neighborList]) => {
    neighborList.forEach(edge => {
      // Create a unique key for this edge (sorted alphabetically)
      const key = [city, edge.destination].sort().join('--');
      if (drawn.has(key)) return; // Already drawn the other direction
      drawn.add(key);

      const pos1 = positions[city];
      const pos2 = positions[edge.destination];
      if (!pos1 || !pos2) return;

      // Create SVG group for this edge
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.id = `edge-${key}`;

      // The line
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', `${pos1[0]}%`);
      line.setAttribute('y1', `${pos1[1]}%`);
      line.setAttribute('x2', `${pos2[0]}%`);
      line.setAttribute('y2', `${pos2[1]}%`);
      line.classList.add('edge-line');
      line.dataset.from = city;
      line.dataset.to = edge.destination;

      // Weight label at midpoint
      const midX = (pos1[0] + pos2[0]) / 2;
      const midY = (pos1[1] + pos2[1]) / 2;

      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('x', `${midX}%`);
      text.setAttribute('y', `${midY}%`);
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('dominant-baseline', 'middle');
      text.classList.add('edge-weight');
      text.textContent = edge.weight;

      // Background rect for weight label readability
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('x', `calc(${midX}% - 14px)`);
      rect.setAttribute('y', `calc(${midY}% - 7px)`);
      rect.setAttribute('width', '28');
      rect.setAttribute('height', '14');
      rect.setAttribute('rx', '3');
      rect.setAttribute('fill', '#0a0c10');
      rect.setAttribute('fill-opacity', '0.85');

      g.appendChild(line);
      g.appendChild(rect);
      g.appendChild(text);
      edgesSvg.appendChild(g);
    });
  });
}

/**
 * Draw all nodes as HTML divs positioned absolutely on the canvas.
 * Each node shows: city abbreviation + full name + distance.
 */
function drawNodes(positions, edges) {
  Object.entries(positions).forEach(([city, pos]) => {
    const nodeEl = document.createElement('div');
    nodeEl.classList.add('node');
    nodeEl.id = `node-${sanitizeId(city)}`;
    nodeEl.style.left = `${pos[0]}%`;
    nodeEl.style.top  = `${pos[1]}%`;
    nodeEl.dataset.city = city;

    // Circle with city abbreviation
    const circle = document.createElement('div');
    circle.classList.add('node-circle');
    circle.textContent = getAbbreviation(city);

    // Full city name label
    const label = document.createElement('div');
    label.classList.add('node-label');
    label.textContent = city;

    // Distance label (shows current best distance during animation)
    const distEl = document.createElement('div');
    distEl.classList.add('node-dist');
    distEl.id = `node-dist-${sanitizeId(city)}`;
    distEl.textContent = '∞';

    nodeEl.appendChild(circle);
    nodeEl.appendChild(label);
    nodeEl.appendChild(distEl);

    // Click to set as source/destination
    nodeEl.addEventListener('click', () => handleNodeClick(city));

    nodesContainer.appendChild(nodeEl);
  });
}

/**
 * Get a short 2–3 letter abbreviation for a city.
 */
function getAbbreviation(city) {
  // Special case for "Cox's Bazar"
  if (city === "Cox's Bazar") return "COX";
  // First 3 letters uppercase
  return city.substring(0, 3).toUpperCase();
}

/**
 * Convert city name to a valid CSS/HTML id (no spaces, apostrophes, etc.)
 */
function sanitizeId(city) {
  return city.replace(/[^a-zA-Z0-9]/g, '_');
}

// ============================================================
// EVENT LISTENERS
// ============================================================

function setupEventListeners() {
  // Run button: start the algorithm
  runBtn.addEventListener('click', handleRunClick);

  // Reset button: clear everything
  resetBtn.addEventListener('click', handleReset);

  // Swap source and destination
  swapBtn.addEventListener('click', () => {
    const tmp = sourceSelect.value;
    sourceSelect.value = destSelect.value;
    destSelect.value = tmp;
  });

  // Speed buttons
  document.querySelectorAll('.speed-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.speed-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.animationDelay = parseInt(btn.dataset.speed, 10);
    });
  });

  // Highlight node on select change
  sourceSelect.addEventListener('change', () => {
    state.sourceCity = sourceSelect.value;
    highlightSelectedNodes();
  });

  destSelect.addEventListener('change', () => {
    state.destCity = destSelect.value;
    highlightSelectedNodes();
  });
}

/**
 * Handle clicking on a node in the graph.
 * First click = set source, second click = set destination.
 */
function handleNodeClick(city) {
  if (!sourceSelect.value || destSelect.value) {
    // Set as source if empty or both filled
    sourceSelect.value = city;
    destSelect.value = '';
  } else {
    destSelect.value = city;
  }
  state.sourceCity = sourceSelect.value;
  state.destCity = destSelect.value;
  highlightSelectedNodes();
}

/**
 * Highlight source (green) and destination (red) nodes based on dropdowns.
 */
function highlightSelectedNodes() {
  // Remove source/destination classes from all nodes
  document.querySelectorAll('.node').forEach(n => {
    n.classList.remove('source', 'destination');
  });

  if (sourceSelect.value) {
    getNodeEl(sourceSelect.value)?.classList.add('source');
    setNodeDist(sourceSelect.value, '0');
  }
  if (destSelect.value) {
    getNodeEl(destSelect.value)?.classList.add('destination');
  }
}

// ============================================================
// MAIN FLOW: Run button → API call → Animate steps
// ============================================================

/**
 * Called when the user clicks "Find Shortest Path".
 */
async function handleRunClick() {
  const source = sourceSelect.value;
  const dest   = destSelect.value;

  // Validation
  if (!source || !dest) {
    showError('Please select both a source and a destination city.');
    return;
  }
  if (source === dest) {
    showError('Source and destination must be different cities.');
    return;
  }
  if (state.animating) return; // Already running

  // Prepare UI for new run
  handleReset(false); // Reset visuals but keep selections

  // Mark source and destination visually
  getNodeEl(source)?.classList.add('source');
  getNodeEl(dest)?.classList.add('destination');
  setNodeDist(source, '0');

  // Show loading spinner
  showLoading(true);
  runBtn.disabled = true;

  try {
    // ---- CALL THE BACKEND API ----
    const response = await fetch('/api/shortest-path', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source, destination: dest }),
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();

    // Hide loading, start animation
    showLoading(false);
    state.steps = data.steps;
    state.animating = true;

    // Initialize distances panel with ∞ for all cities
    if (data.steps.length > 0) {
      initDistancesPanel(data.steps[0].distances);
    }

    // ---- ANIMATE STEPS ONE BY ONE ----
    animateSteps(data.steps, data.shortestPath, data.totalDistance, data.found);

  } catch (err) {
    showLoading(false);
    runBtn.disabled = false;
    console.error('API Error:', err);
    showError('Failed to reach the backend. Is Spring Boot running on port 8080?');
  }
}

// ============================================================
// ANIMATION ENGINE: Step-by-step Dijkstra visualization
// ============================================================

/**
 * Animate each step from the backend with a delay between them.
 *
 * Each "step" is a snapshot from the backend telling us:
 *   - What's happening (VISIT, NEIGHBOR, UPDATE, SKIP, DONE)
 *   - Which city is current
 *   - Which neighbor we're checking
 *   - The priority queue state
 *   - All current distances
 *
 * We process them sequentially with setTimeout.
 */
function animateSteps(steps, shortestPath, totalDistance, found) {
  let index = 0;

  function processNextStep() {
    if (index >= steps.length) {
      // All steps done: show final result
      state.animating = false;
      runBtn.disabled = false;
      showFinalResult(shortestPath, totalDistance, found);
      return;
    }

    const step = steps[index];
    index++;

    // Process this step
    processStep(step);

    // Schedule next step
    state.animationTimer = setTimeout(processNextStep, state.animationDelay);
  }

  processNextStep();
}

/**
 * Process a single algorithm step: update UI to reflect this moment.
 */
function processStep(step) {
  const { type, currentNode, neighborNode, newDistance, message, priorityQueueState, distances } = step;

  // 1. Add to step log
  addLogEntry(type, message);

  // 2. Update distances panel
  if (distances) {
    updateDistancesPanel(distances, currentNode, neighborNode, type);
  }

  // 3. Update priority queue panel
  if (priorityQueueState) {
    updatePriorityQueue(priorityQueueState);
  }

  // 4. Update node visual states
  switch (type) {
    case 'VISIT':
      // Un-highlight previously visiting node → mark as visited (grey)
      document.querySelectorAll('.node.visiting').forEach(n => {
        if (!n.classList.contains('source') && !n.classList.contains('destination')) {
          n.classList.remove('visiting');
          n.classList.add('visited');
        }
      });
      // Also un-highlight neighbor nodes
      document.querySelectorAll('.node.updated').forEach(n => {
        if (!n.classList.contains('source') && !n.classList.contains('destination')) {
          n.classList.remove('updated');
        }
      });
      // Mark current node as "visiting"
      setNodeState(currentNode, 'visiting');
      // Update distance label on the node
      if (distances) setNodeDist(currentNode, distances[currentNode]);
      break;

    case 'NEIGHBOR':
      // Highlight the edge being examined
      highlightEdge(currentNode, neighborNode, 'active');
      break;

    case 'UPDATE':
      // Mark neighbor as updated (cyan glow)
      setNodeState(neighborNode, 'updated');
      // Update distance label
      setNodeDist(neighborNode, newDistance);
      // Keep edge highlighted
      highlightEdge(currentNode, neighborNode, 'active');
      break;

    case 'SKIP':
      // Remove active edge highlight
      resetEdgeHighlight(currentNode, neighborNode);
      break;

    case 'DONE':
      // Remove visiting state
      document.querySelectorAll('.node.visiting').forEach(n => {
        if (!n.classList.contains('source') && !n.classList.contains('destination')) {
          n.classList.remove('visiting');
          n.classList.add('visited');
        }
      });
      // Update PQ to empty
      updatePriorityQueue([]);
      break;
  }
}

// ============================================================
// FINAL RESULT: Show the shortest path with animation
// ============================================================

/**
 * After all steps are animated, highlight the final shortest path.
 */
function showFinalResult(path, totalDistance, found) {
  if (!found || !path || path.length === 0) {
    addLogEntry('DONE', '❌ No path found!');
    return;
  }

  // 1. Remove all state classes from nodes
  document.querySelectorAll('.node').forEach(n => {
    n.classList.remove('visiting', 'updated', 'visited');
  });

  // 2. Highlight path nodes with staggered animation
  path.forEach((city, i) => {
    setTimeout(() => {
      const el = getNodeEl(city);
      if (el) {
        el.classList.remove('visiting', 'updated', 'visited', 'source', 'destination');
        el.classList.add('path-node');
      }
    }, i * 200);
  });

  // 3. Draw path edges
  for (let i = 0; i < path.length - 1; i++) {
    const from = path[i];
    const to   = path[i + 1];
    setTimeout(() => {
      highlightEdge(from, to, 'path');
    }, i * 200 + 100);
  }

  // 4. Show result card with path and distance
  setTimeout(() => {
    resultCard.style.display = 'block';
    resultCard.style.animation = 'popIn 0.4s ease';

    // Build path display
    resultPath.innerHTML = '';
    path.forEach((city, i) => {
      const span = document.createElement('span');
      span.classList.add('path-city');
      span.textContent = city;
      resultPath.appendChild(span);

      if (i < path.length - 1) {
        const arrow = document.createElement('span');
        arrow.classList.add('path-arrow');
        arrow.textContent = '→';
        resultPath.appendChild(arrow);
      }
    });

    resultDistance.textContent = `${totalDistance} km`;

    // Mark path nodes in distances panel
    path.forEach(city => {
      const cell = document.getElementById(`dist-cell-${sanitizeId(city)}`);
      if (cell) {
        cell.classList.remove('dist-updated', 'dist-source');
        cell.classList.add('dist-path');
      }
    });
  }, path.length * 200 + 200);
}

// ============================================================
// UI HELPER FUNCTIONS
// ============================================================

/**
 * Get a node's DOM element by city name.
 */
function getNodeEl(city) {
  return document.getElementById(`node-${sanitizeId(city)}`);
}

/**
 * Set a node's visual state (removes conflicting states first).
 * State can be: 'source', 'destination', 'visiting', 'updated', 'visited', 'path-node'
 */
function setNodeState(city, newState) {
  const el = getNodeEl(city);
  if (!el) return;

  // Don't override source/destination markers
  if (el.classList.contains('source') && newState !== 'path-node') return;
  if (el.classList.contains('destination') && newState !== 'path-node') return;

  // Remove conflicting states
  const states = ['visiting', 'updated', 'visited', 'path-node'];
  states.forEach(s => {
    if (s !== newState) el.classList.remove(s);
  });

  el.classList.add(newState);
}

/**
 * Update the distance label shown below a node.
 */
function setNodeDist(city, dist) {
  const el = document.getElementById(`node-dist-${sanitizeId(city)}`);
  if (!el) return;

  const INF = 999999 / 2; // Our "infinity" value from backend
  if (dist === null || dist === undefined || dist >= INF) {
    el.textContent = '∞';
  } else {
    el.textContent = `${dist} km`;
  }
}

/**
 * Highlight an edge between two cities.
 * mode: 'active' (yellow) or 'path' (green)
 */
function highlightEdge(from, to, mode) {
  const key = [from, to].sort().join('--');
  const g   = document.getElementById(`edge-${key}`);
  if (!g) return;

  const line   = g.querySelector('.edge-line');
  const weight = g.querySelector('.edge-weight');
  if (!line) return;

  if (mode === 'active') {
    line.classList.remove('edge-path');
    line.classList.add('edge-active');
    weight?.classList.add('weight-active');
  } else if (mode === 'path') {
    line.classList.remove('edge-active');
    line.classList.add('edge-path');
    weight?.classList.add('weight-path');
    weight?.classList.remove('weight-active');
  }
}

/**
 * Remove all highlights from an edge.
 */
function resetEdgeHighlight(from, to) {
  const key = [from, to].sort().join('--');
  const g   = document.getElementById(`edge-${key}`);
  if (!g) return;

  const line   = g.querySelector('.edge-line');
  const weight = g.querySelector('.edge-weight');
  line?.classList.remove('edge-active', 'edge-path');
  weight?.classList.remove('weight-active', 'weight-path');
}

// ============================================================
// PRIORITY QUEUE PANEL
// ============================================================

/**
 * Update the Priority Queue display with current queue state.
 * queueState: array of strings like ["Chittagong(264)", "Sylhet(244)"]
 */
function updatePriorityQueue(queueState) {
  pqContainer.innerHTML = '';

  if (!queueState || queueState.length === 0) {
    pqContainer.innerHTML = '<div class="pq-empty">Queue is empty</div>';
    return;
  }

  queueState.forEach((item, index) => {
    // Parse "CityName(distance)" format
    const match = item.match(/^(.+)\((\d+)\)$/);
    if (!match) return;

    const city = match[1];
    const dist = match[2];

    const div = document.createElement('div');
    div.classList.add('pq-item');
    if (index === 0) div.classList.add('pq-top'); // First item = minimum

    div.innerHTML = `
      <span class="pq-rank">#${index + 1}</span>
      <span class="pq-city">${city}</span>
      <span class="pq-dist">${dist} km</span>
    `;

    pqContainer.appendChild(div);
  });
}

// ============================================================
// DISTANCES PANEL
// ============================================================

/**
 * Initialize the distances panel with all cities showing ∞.
 */
function initDistancesPanel(distances) {
  distancesGrid.innerHTML = '';

  const INF = 999999 / 2;

  Object.entries(distances).sort((a, b) => a[0].localeCompare(b[0])).forEach(([city, dist]) => {
    const cell = document.createElement('div');
    cell.classList.add('dist-cell');
    cell.id = `dist-cell-${sanitizeId(city)}`;

    const isInfinity = dist >= INF;
    if (isInfinity) cell.classList.add('dist-infinity');
    if (city === sourceSelect.value) {
      cell.classList.add('dist-source');
    }

    cell.innerHTML = `
      <span class="dist-city-name">${city}</span>
      <span class="dist-city-val">${isInfinity ? '∞' : dist}</span>
    `;

    distancesGrid.appendChild(cell);
  });
}

/**
 * Update the distances panel to reflect new distances.
 */
function updateDistancesPanel(distances, currentNode, neighborNode, type) {
  const INF = 999999 / 2;
  const source = sourceSelect.value;

  Object.entries(distances).forEach(([city, dist]) => {
    const cell = document.getElementById(`dist-cell-${sanitizeId(city)}`);
    if (!cell) return;

    const valEl = cell.querySelector('.dist-city-val');
    if (!valEl) return;

    const isInfinity = dist >= INF;
    const displayVal = isInfinity ? '∞' : `${dist}`;

    // Only update if value changed
    if (valEl.textContent !== displayVal) {
      valEl.textContent = displayVal;
    }

    // Update classes
    cell.classList.remove('dist-source', 'dist-updated', 'dist-infinity');

    if (city === source) {
      cell.classList.add('dist-source');
    } else if (!isInfinity && type === 'UPDATE' && city === neighborNode) {
      cell.classList.add('dist-updated');
    } else if (isInfinity) {
      cell.classList.add('dist-infinity');
    }
  });
}

// ============================================================
// STEP LOG
// ============================================================

/**
 * Add an entry to the step log panel.
 */
function addLogEntry(type, message) {
  // Remove "empty" placeholder
  const empty = stepLog.querySelector('.log-empty');
  if (empty) empty.remove();

  const entry = document.createElement('div');
  entry.classList.add('log-entry', type);
  entry.textContent = message;

  stepLog.appendChild(entry);

  // Auto-scroll to bottom
  stepLog.scrollTop = stepLog.scrollHeight;

  // Keep log from getting too long (max 50 entries visible)
  while (stepLog.children.length > 50) {
    stepLog.removeChild(stepLog.firstChild);
  }
}

// ============================================================
// RESET
// ============================================================

/**
 * Reset all visual state back to the initial graph view.
 * keepSelections: if true, don't clear the dropdowns
 */
function handleReset(keepSelections = true) {
  // Cancel any running animation
  if (state.animationTimer) {
    clearTimeout(state.animationTimer);
    state.animationTimer = null;
  }
  state.animating = false;
  state.steps = [];

  // Re-draw the graph (removes all highlights)
  if (state.graphData) {
    drawGraph(state.graphData);
    highlightSelectedNodes(); // Re-apply source/dest highlights after redraw
  }

  // Clear panels
  pqContainer.innerHTML = '<div class="pq-empty">Queue is empty</div>';
  stepLog.innerHTML     = '<div class="log-empty">Steps will appear here…</div>';
  distancesGrid.innerHTML = '';
  resultCard.style.display = 'none';

  // Re-enable run button
  runBtn.disabled = false;
}

// ============================================================
// LOADING STATE
// ============================================================

function showLoading(visible) {
  loadingOverlay.style.display = visible ? 'flex' : 'none';
}

// ============================================================
// ERROR HANDLING
// ============================================================

function showError(message) {
  // Show in step log as an error entry
  stepLog.innerHTML = '';
  const entry = document.createElement('div');
  entry.classList.add('log-entry', 'DONE');
  entry.style.borderColor = 'var(--red)';
  entry.style.background  = 'var(--red-dim)';
  entry.style.color       = 'var(--red)';
  entry.textContent       = '⚠️ ' + message;
  stepLog.appendChild(entry);

  console.error('Pathfinder Error:', message);
}

// ============================================================
// UTILITY
// ============================================================

/**
 * Format distance for display.
 * Returns "∞" for very large numbers, otherwise "XXX km"
 */
function formatDist(dist) {
  return dist >= 999999 / 2 ? '∞' : `${dist} km`;
}
