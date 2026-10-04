import heapq
from typing import Dict, List, Tuple, Optional, Any
from sqlalchemy.orm import Session
from app.models.navigation import NavigationNode, NavigationEdge


def find_shortest_campus_path(
    db: Session,
    source_node_id: int,
    destination_node_id: int,
    accessible_only: bool = False
) -> Optional[Dict[str, Any]]:
    """
    Dijkstra shortest path algorithm across campus graph.
    Returns:
    - total_distance_meters
    - estimated_walking_seconds
    - steps (turn-by-turn instructions with lat/lng and floor)
    - coordinates list for Leaflet Polyline rendering [[lat, lng], ...]
    """
    nodes = {node.id: node for node in db.query(NavigationNode).all()}
    if source_node_id not in nodes or destination_node_id not in nodes:
        return None

    # Fetch edges
    query = db.query(NavigationEdge)
    if accessible_only:
        query = query.filter(NavigationEdge.is_accessible == True)
    edges = query.all()

    # Build bidirectional graph: node_id -> list of (neighbor_id, distance, seconds, edge_type)
    graph: Dict[int, List[Tuple[int, float, int, str]]] = {node_id: [] for node_id in nodes}
    for e in edges:
        if e.start_node_id in graph and e.end_node_id in graph:
            graph[e.start_node_id].append((e.end_node_id, e.distance_meters, e.estimated_walking_seconds, e.edge_type))
            graph[e.end_node_id].append((e.start_node_id, e.distance_meters, e.estimated_walking_seconds, e.edge_type))

    # Priority queue: (cost, current_node_id, path_nodes, path_edges)
    queue = [(0.0, 0, source_node_id, [source_node_id])]
    visited = {}

    best_dist = float('inf')
    best_time = 0
    best_path: List[int] = []

    while queue:
        dist, elapsed_sec, curr, path = heapq.heappop(queue)

        if curr in visited and visited[curr] <= dist:
            continue
        visited[curr] = dist

        if curr == destination_node_id:
            best_dist = dist
            best_time = elapsed_sec
            best_path = path
            break

        for neighbor, edge_dist, edge_sec, edge_type in graph.get(curr, []):
            new_dist = dist + edge_dist
            new_time = elapsed_sec + edge_sec
            if neighbor not in visited or visited[neighbor] > new_dist:
                heapq.heappush(queue, (new_dist, new_time, neighbor, path + [neighbor]))

    if not best_path:
        return None

    # Construct step-by-step guidance
    steps = []
    coordinates = []
    for idx, nid in enumerate(best_path):
        node = nodes[nid]
        coordinates.append([node.latitude, node.longitude])

        if idx == 0:
            instruction = f"Start at {node.name}"
        elif idx == len(best_path) - 1:
            instruction = f"Arrive at destination: {node.name}"
        else:
            prev_node = nodes[best_path[idx - 1]]
            floor_diff = node.floor_number - prev_node.floor_number
            if floor_diff > 0:
                instruction = f"Take stairs / elevator up to Floor {node.floor_number} towards {node.name}"
            elif floor_diff < 0:
                instruction = f"Take stairs / elevator down to Floor {node.floor_number} towards {node.name}"
            else:
                instruction = f"Walk along corridor / walkway towards {node.name}"

        steps.append({
            "step_number": idx + 1,
            "node_id": node.id,
            "instruction": instruction,
            "latitude": node.latitude,
            "longitude": node.longitude,
            "floor_number": node.floor_number
        })

    return {
        "source": nodes[source_node_id].name,
        "destination": nodes[destination_node_id].name,
        "total_distance_meters": round(best_dist, 1),
        "estimated_walking_seconds": int(best_time if best_time > 0 else (best_dist / 1.3)),  # ~1.3 m/s walking speed
        "steps": steps,
        "coordinates": coordinates
    }
