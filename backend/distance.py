from geopy.distance import geodesic


def calculate_distance(user_location, zone_location):
    return geodesic(user_location, zone_location).km
