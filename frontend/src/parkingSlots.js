// ==================================================
// parkingSlots.js
// LAND-SAFE fixed parking slots for Kollam & TVM
// ==================================================

const SLOTS_PER_CENTER = 100; // 100 × 5 centers = 500 per district
const RADIUS_METERS = 3500;

// LAND-SAFE URBAN CENTERS
const DISTRICTS = [
  {
    name: "Kollam",
    prefix: "KLM",
    centers: [
      { lat: 8.8932, lon: 76.6141 }, // Kollam town
      { lat: 8.8810, lon: 76.5847 }, // Karicode
      { lat: 8.9351, lon: 76.6262 }, // Kottarakkara road
      { lat: 8.8689, lon: 76.6315 }, // Kavanad inland
      { lat: 8.9104, lon: 76.6811 }, // Kundara inland
    ],
  },
  {
    name: "Thiruvananthapuram",
    prefix: "TVM",
    centers: [
      { lat: 8.5241, lon: 76.9366 }, // TVM city
      { lat: 8.5061, lon: 76.9555 }, // Poojappura
      { lat: 8.5493, lon: 76.9094 }, // Kazhakuttom
      { lat: 8.4716, lon: 76.9808 }, // Neyyattinkara
      { lat: 8.5610, lon: 76.8767 }, // Attingal inland
    ],
  },
];

// deterministic pseudo-random
function seeded(seed) {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

// meters → lat/lon
function metersToLatLon(dx, dy, baseLat) {
  return {
    latOffset: dy / 111000,
    lonOffset: dx / (111000 * Math.cos((baseLat * Math.PI) / 180)),
  };
}

// build FIXED slots ONCE
const ALL_SLOTS = (() => {
  const slots = [];
  let idCounter = 1;

  DISTRICTS.forEach((d, di) => {
    d.centers.forEach((c, ci) => {
      for (let i = 0; i < SLOTS_PER_CENTER; i++) {
        const seed = di * 100000 + ci * 1000 + i * 17;

        const r = seeded(seed) * RADIUS_METERS;
        const theta = seeded(seed + 99) * 2 * Math.PI;

        const dx = r * Math.cos(theta);
        const dy = r * Math.sin(theta);

        const { latOffset, lonOffset } = metersToLatLon(
          dx,
          dy,
          c.lat
        );

        slots.push({
          id: `${d.prefix}-${String(idCounter++).padStart(4, "0")}`,
          district: d.name,
          lat: +(c.lat + latOffset).toFixed(6),
          lon: +(c.lon + lonOffset).toFixed(6),
          status: Math.random() < 0.7 ? "available" : "occupied",
          zone: d.prefix,
        });
      }
    });
  });

  return slots;
})();

// distance (meters)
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
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * REQUIRED BY MapView.js
 */
export function generateParkingSlotsNearUser(userLat, userLon) {
  return ALL_SLOTS.filter(
    (s) => distanceMeters(userLat, userLon, s.lat, s.lon) <= 25000
  );
}
