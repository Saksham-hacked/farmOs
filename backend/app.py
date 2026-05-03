import json
import re
from flask import Flask, request, jsonify
from flask_cors import CORS
from simulator import get_sensor_data, apply_transformer_action
from gemini_client import ask_gemini

app = Flask(__name__)
CORS(app)


def strip_json_fences(text: str) -> str:
    """Strip markdown code fences from Gemini responses."""
    text = text.strip()
    text = re.sub(r"^```(?:json)?\s*", "", text)
    text = re.sub(r"\s*```$", "", text)
    return text.strip()


# ── 1. Sensor Data ─────────────────────────────────────────────────────────────
@app.route("/api/sensor-data", methods=["GET"])
def sensor_data():
    print("[API] GET /api/sensor-data")
    data = get_sensor_data()
    return jsonify(data)


# ── 2. Chat ────────────────────────────────────────────────────────────────────
@app.route("/api/chat", methods=["POST"])
def chat():
    body    = request.get_json(force=True)
    message = body.get("message", "")
    sensor  = body.get("sensor_data", {})
    print(f"[API] POST /api/chat — message: {message[:60]}")

    prompt = (
        "You are FarmEnergyOS AI, an assistant embedded in a smart farm energy "
        "management system in India. You help farmers make decisions about irrigation "
        "scheduling, pump management, and energy cost optimization. You have access "
        "to real-time sensor data. Be concise, practical, and speak like you are "
        "talking to a farmer — avoid jargon. Always give a clear recommendation. "
        f"Current sensor data: {json.dumps(sensor)}\n\n"
        f"Farmer asks: {message}"
    )

    try:
        reply = ask_gemini(prompt)
    except Exception as e:
        return jsonify({"reply": f"Sorry, I could not reach the AI right now. Error: {e}"}), 500

    return jsonify({"reply": reply})


# ── 3. Generate Schedule ───────────────────────────────────────────────────────
@app.route("/api/generate-schedule", methods=["POST"])
def generate_schedule():
    body   = request.get_json(force=True)
    sensor = body.get("sensor_data", {})
    print("[API] POST /api/generate-schedule")

    prompt = (
        "You are an AI irrigation scheduler for an Indian farm. Based on the sensor "
        "data provided, generate a 24-hour pump irrigation schedule for today. The "
        "goal is to: (1) avoid peak electricity tariff hours which are 6am-10am and "
        "6pm-10pm, (2) keep transformer load below 85% at all times, (3) ensure "
        "crops get adequate water based on soil moisture. "
        "Return ONLY a JSON array with no extra text, no markdown, no code fences. "
        "The array should have 24 items, one per hour starting from hour 0. "
        "Each item must have these fields: "
        "hour (0-23), pump_a (true or false), pump_b (true or false), "
        "pump_c (true or false), pump_d (true or false), "
        "reason (one short sentence explaining why). "
        f"Sensor data: {json.dumps(sensor)}"
    )

    try:
        raw = ask_gemini(prompt)
        cleaned = strip_json_fences(raw)
        schedule = json.loads(cleaned)
    except json.JSONDecodeError as e:
        print(f"[ERROR] Schedule JSON parse failed: {e}\nRaw: {raw[:300]}")
        return jsonify({"error": f"AI returned invalid JSON: {e}", "raw": raw}), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500

    print(f"[API] Schedule generated — {len(schedule)} hours")
    return jsonify(schedule)


# ── 4. Transformer Action ──────────────────────────────────────────────────────
@app.route("/api/transformer-action", methods=["POST"])
def transformer_action():
    body         = request.get_json(force=True)
    load_percent = body.get("load_percent", 70)
    print(f"[API] POST /api/transformer-action — load: {load_percent}%")

    prompt = (
        f"The farm transformer is currently at {load_percent}% load. "
        "As the FarmEnergyOS load balancer AI, decide which pumps to delay or stop. "
        "Return ONLY a JSON object with no markdown and no extra text. "
        "The object should have these fields: "
        "action (a string like 'delayed' or 'blocked' or 'safe'), "
        "affected_pumps (an array of pump names like ['Pump C', 'Pump D']), "
        "delay_minutes (a number: 0 or 15 or 30), "
        "message (one sentence explaining the decision to the farmer)."
    )

    try:
        raw     = ask_gemini(prompt)
        cleaned = strip_json_fences(raw)
        result  = json.loads(cleaned)
        apply_transformer_action(result)
    except json.JSONDecodeError as e:
        print(f"[ERROR] Transformer JSON parse failed: {e}\nRaw: {raw[:300]}")
        return jsonify({"error": f"AI returned invalid JSON: {e}", "raw": raw}), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500

    print(f"[API] Transformer action: {result.get('action')} — {result.get('affected_pumps')}")
    return jsonify(result)


if __name__ == "__main__":
    print("🌱 FarmEnergyOS backend starting on http://127.0.0.1:5000")
    app.run(debug=True, port=5000)
