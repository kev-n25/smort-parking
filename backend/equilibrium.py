from cost import total_cost
from distance import calculate_distance


def compute_nash_equilibrium(
    zones,
    user_location,
    incoming_drivers=20
):
    # Deep copy so original data is untouched
    zones = {k: v.copy() for k, v in zones.items()}

    for _ in range(incoming_drivers):
        costs = {}

        for zone_id, zone in zones.items():
            distance = calculate_distance(
                user_location,
                (zone["lat"], zone["lon"])
            )

            cost = total_cost(
                distance,
                zone["price"],
                zone["occupied"],
                zone["capacity"]
            )

            costs[zone_id] = cost

        # Selfish driver chooses minimum cost
        chosen_zone = min(costs, key=costs.get)
        zones[chosen_zone]["occupied"] += 1

    return zones
