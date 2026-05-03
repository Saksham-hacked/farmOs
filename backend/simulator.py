import random

# Base state — drifts naturally over time
_state = {
    "grid_voltage": 233.0,
    "soil_moisture": 55.0,
    "temperature": 33.0,
    "humidity": 70.0,
    "active_pumps": 2,
    "transformer_load": 62.0,
    "energy_used_today": 18.0,
    "cost_saved": 220.0,
    "pump_status": {
        "pumpA": {"running": True,  "load_percent": 78, "delayed_minutes": 0},
        "pumpB": {"running": True,  "load_percent": 65, "delayed_minutes": 0},
        "pumpC": {"running": False, "load_percent": 0,  "delayed_minutes": 15},
        "pumpD": {"running": False, "load_percent": 0,  "delayed_minutes": 30},
    }
}


def _clamp(value, lo, hi):
    return max(lo, min(hi, value))


def get_sensor_data() -> dict:
    """Return sensor readings with small random drift each call."""
    s = _state

    s["grid_voltage"]      = _clamp(s["grid_voltage"]      + random.uniform(-0.8, 0.8), 220, 245)
    s["soil_moisture"]     = _clamp(s["soil_moisture"]     + random.uniform(-1.0, 0.5), 30, 80)
    s["temperature"]       = _clamp(s["temperature"]       + random.uniform(-0.3, 0.4), 25, 42)
    s["humidity"]          = _clamp(s["humidity"]          + random.uniform(-0.5, 0.5), 50, 90)
    s["energy_used_today"] = _clamp(s["energy_used_today"] + random.uniform(0, 0.05),   8, 40)
    s["cost_saved"]        = _clamp(s["cost_saved"]        + random.uniform(0, 0.4),    80, 500)

    # Transformer load trends with running pumps
    running_count = sum(1 for p in s["pump_status"].values() if p["running"])
    s["active_pumps"] = running_count
    trend = 0.6 * running_count - 0.3 * (4 - running_count)
    s["transformer_load"] = _clamp(
        s["transformer_load"] + trend + random.uniform(-1.0, 1.0), 40, 95
    )

    # Drift individual pump loads
    for key, pump in s["pump_status"].items():
        if pump["running"]:
            pump["load_percent"] = _clamp(
                pump["load_percent"] + random.randint(-3, 3), 40, 100
            )

    import copy
    return copy.deepcopy(s)


def apply_transformer_action(action_data: dict):
    """Apply AI transformer action to pump state."""
    affected = action_data.get("affected_pumps", [])
    delay    = action_data.get("delay_minutes", 0)
    act      = action_data.get("action", "safe")

    pump_map = {
        "Pump A": "pumpA", "Pump B": "pumpB",
        "Pump C": "pumpC", "Pump D": "pumpD"
    }

    for pump_name in affected:
        key = pump_map.get(pump_name)
        if key and key in _state["pump_status"]:
            if act == "blocked":
                _state["pump_status"][key]["running"] = False
                _state["pump_status"][key]["load_percent"] = 0
            _state["pump_status"][key]["delayed_minutes"] = delay
