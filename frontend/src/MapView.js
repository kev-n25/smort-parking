import React, { useState, useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
} from "react-leaflet";
import L from "leaflet";

import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

import {
  availableIcon,
  recommendedIcon,
  reservedIcon,
  occupiedIcon,
} from "./slotIcons";

import { generateParkingSlotsNearUser } from "./parkingSlots";

// Fix default Leaflet icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

/* ---------------- HELPER FUNCTIONS ---------------- */

// Create rotated user marker icon
function createRotatedUserIcon(angle) {
  return L.divIcon({
    html: `
      <img
        src="https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png"
        style="transform: rotate(${angle}deg); width: 25px; height: 41px;"
      />
    `,
    iconSize: [25, 41],
    iconAnchor: [12, 20],
    className: "",
  });
}

// Distance in meters (Haversine)
function distanceMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (x) => (x * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) ** 2;

  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

// Nash slot cost calculation
function computeSlotCosts(slots, userLat, userLon) {
  const zoneStats = {};

  slots.forEach((s) => {
    if (!zoneStats[s.zone]) {
      zoneStats[s.zone] = { total: 0, occupied: 0 };
    }
    zoneStats[s.zone].total += 1;
    if (s.status !== "available") zoneStats[s.zone].occupied += 1;
  });

  return slots.map((slot) => {
    const distance = distanceMeters(
      userLat,
      userLon,
      slot.lat,
      slot.lon
    );

    const congestion =
      zoneStats[slot.zone].occupied /
      zoneStats[slot.zone].total;

    const nashCost = Math.round(
      0.6 * distance + 0.4 * congestion * 1000
    );

    return { ...slot, distance, nashCost };
  });
}

// Slot icon selector
function getSlotIcon(slot, recommendedIds) {
  if (slot.status === "occupied") return occupiedIcon;
  if (slot.status === "reserved") return reservedIcon;
  if (recommendedIds.includes(slot.id)) return recommendedIcon;
  return availableIcon;
}

/* ---------------- MAIN COMPONENT ---------------- */

function MapView({ location, heading }) {
  const [slots, setSlots] = useState([]);
  const [recommendedIds, setRecommendedIds] = useState([]);
  const [activeReservation, setActiveReservation] = useState(null);
  const [hasParked, setHasParked] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [routeCoords, setRouteCoords] = useState([]);

  const center = [location.lat, location.lon];

  // Generate slots & Nash recommendations
  useEffect(() => {
    const generated = generateParkingSlotsNearUser(
      location.lat,
      location.lon
    );

    const withCosts = computeSlotCosts(
      generated,
      location.lat,
      location.lon
    );

    const topRecommended = withCosts
      .filter((s) => s.status === "available")
      .sort((a, b) => a.nashCost - b.nashCost)
      .slice(0, 5)
      .map((s) => s.id);

    setSlots(withCosts);
    setRecommendedIds(topRecommended);
  }, [location.lat, location.lon]);

  // Fetch real road route using OSRM
  useEffect(() => {
    if (!selectedSlot) {
      setRouteCoords([]);
      return;
    }

    const url = `https://router.project-osrm.org/route/v1/driving/${location.lon},${location.lat};${selectedSlot.lon},${selectedSlot.lat}?overview=full&geometries=geojson`;

    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        if (data.routes?.length) {
          const coords = data.routes[0].geometry.coordinates.map(
            ([lon, lat]) => [lat, lon]
          );
          setRouteCoords(coords);
        }
      })
      .catch(() => setRouteCoords([]));
  }, [selectedSlot, location.lat, location.lon]);

  /* ----------- SLOT ACTIONS ----------- */

  function reserveSlot(slot) {
    if (hasParked || activeReservation) return;

    setSlots((prev) =>
      prev.map((s) =>
        s.id === slot.id ? { ...s, status: "reserved" } : s
      )
    );

    setActiveReservation(slot.id);
    setSelectedSlot(slot);
  }

  function cancelReservation() {
    if (!activeReservation) return;

    setSlots((prev) =>
      prev.map((s) =>
        s.id === activeReservation
          ? { ...s, status: "available" }
          : s
      )
    );

    setActiveReservation(null);
    setSelectedSlot(null);
    setRouteCoords([]);
  }

  function confirmParking(slot) {
    setSlots((prev) =>
      prev.map((s) =>
        s.id === slot.id ? { ...s, status: "occupied" } : s
      )
    );
    setHasParked(true);
    setActiveReservation(null);
  }

  function leaveParking() {
    setSlots((prev) =>
      prev.map((s) =>
        s.id === selectedSlot.id
          ? { ...s, status: "available" }
          : s
      )
    );
    setHasParked(false);
    setSelectedSlot(null);
    setRouteCoords([]);
  }

  /* ---------------- RENDER ---------------- */

  return (
    <MapContainer center={center} zoom={13} style={{ height: "100%" }}>
      <TileLayer
        attribution='&copy; OpenStreetMap contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {/* USER MARKER */}
      <Marker
        position={center}
        icon={createRotatedUserIcon(heading)}
      >
        <Popup>
          <strong>Your Location</strong>
          <br />
          Heading: {Math.round(heading)}°
          <br />
          {activeReservation && (
            <button onClick={cancelReservation}>
              Cancel Reservation
            </button>
          )}
          {hasParked && (
            <button onClick={leaveParking}>Leave Parking</button>
          )}
        </Popup>
      </Marker>

      {/* ROUTE */}
      {routeCoords.length > 0 && (
        <Polyline
          positions={routeCoords}
          pathOptions={{ color: "#8f00ff", weight: 5 }}
        />
      )}

      {/* PARKING SLOTS */}
      {slots.map((slot) => (
        <Marker
          key={slot.id}
          position={[slot.lat, slot.lon]}
          icon={getSlotIcon(slot, recommendedIds)}
          eventHandlers={{
            click: () =>
              slot.status === "available" && reserveSlot(slot),
          }}
        >
          <Popup>
            <strong>Slot {slot.id}</strong>
            <br />
            Distance: {slot.distance} m
            <br />
            Nash Cost: {slot.nashCost}
            <br />
            Status: {slot.status}

            {slot.status === "reserved" &&
              activeReservation === slot.id && (
                <>
                  <br />
                  <button onClick={() => confirmParking(slot)}>
                    Confirm Parking
                  </button>
                  <br />
                  <button onClick={cancelReservation}>
                    Cancel Reservation
                  </button>
                </>
              )}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}

export default MapView;
