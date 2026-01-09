import L from "leaflet";

const baseOptions = {
  shadowUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
};

// 🟢 Normal available
export const availableIcon = new L.Icon({
  ...baseOptions,
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png",
});

// 🟣 Nash-recommended available
export const recommendedIcon = new L.Icon({
  ...baseOptions,
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-violet.png",
});

// 🟡 Reserved
export const reservedIcon = new L.Icon({
  ...baseOptions,
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-yellow.png",
});

// ⚫ Occupied
export const occupiedIcon = new L.Icon({
  ...baseOptions,
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-grey.png",
});
