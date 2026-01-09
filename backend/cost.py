def congestion_cost(occupied, capacity):
    rho = occupied / capacity
    if rho >= 0.99:
        return float("inf")
    return rho / (1 - rho)


def total_cost(distance, price, occupied, capacity):
    return distance + price + congestion_cost(occupied, capacity)
