import React, { useEffect, useState, useRef } from "react";
import MapView from "./MapView";

function App() {
  const [location, setLocation] = useState(null);
  const [heading, setHeading] = useState(0);
  const [error, setError] = useState(null);
  const prevPosition = useRef(null);

  // Compute bearing from movement (fallback)
  function calculateBearing(lat1, lon1, lat2, lon2) {
    const toRad = (x) => (x * Math.PI) / 180;
    const toDeg = (x) => (x * 180) / Math.PI;

    const dLon = toRad(lon2 - lon1);
    const y = Math.sin(dLon) * Math.cos(toRad(lat2));
    const x =
      Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
      Math.sin(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.cos(dLon);

    return (toDeg(Math.atan2(y, x)) + 360) % 360;
  }

  useEffect(() => {
    if (!navigator.geolocation) {
      setError("Geolocation not supported.");
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, heading } = pos.coords;

        // Use GPS heading if available
        if (heading !== null && !isNaN(heading)) {
          setHeading(heading);
        } else if (prevPosition.current) {
          // Fallback: compute bearing from movement
          const bearing = calculateBearing(
            prevPosition.current.lat,
            prevPosition.current.lon,
            latitude,
            longitude
          );
          setHeading(bearing);
        }

        setLocation({ lat: latitude, lon: longitude });
        prevPosition.current = { lat: latitude, lon: longitude };
      },
      () => setError("Location permission denied."),
      {
        enableHighAccuracy: true,
        maximumAge: 1000,
        timeout: 5000,
      }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  if (error) return <p>{error}</p>;
  if (!location) return <p>Detecting your location...</p>;

  return (
    <div style={{ padding: "20px" }}>
      <h1>Smart Parking System</h1>
      <p>User orientation updates in real time.</p>

      <div style={{ height: "600px" }}>
        <MapView location={location} heading={heading} />
      </div>
    </div>
  );
}

export default App;
