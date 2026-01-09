from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from data import parking_zones
from equilibrium import compute_nash_equilibrium

app = FastAPI()

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def root():
    return {"message": "Smart Parking Nash Equilibrium API"}

@app.get("/equilibrium")
def get_equilibrium(
    lat: float = 12.9716,
    lon: float = 77.5946,
    drivers: int = 20
):
    user_location = (lat, lon)

    result = compute_nash_equilibrium(
        parking_zones,
        user_location,
        incoming_drivers=drivers
    )

    return result
