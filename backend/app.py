from datetime import datetime
from flask import Flask, jsonify, request
from flask_cors import CORS
from mysql.connector import Error
from db import database_connection

app = Flask(__name__)
CORS(app)
APP_PORT = 5000
ALLOWED_PRIORITIES = {"low", "medium", "high"}

def error_response(message, status):
    return jsonify({"success": False, "message": message}), status

@app.get("/health")
def health():
    database_status = "unavailable"
    try:
        with database_connection() as connection:
            cursor = connection.cursor()
            cursor.execute("SELECT 1")
            cursor.fetchone()
            cursor.close()
            database_status = "available"
    except Error:
        pass

    return jsonify({
        "success": True,
        "service": "service-request-backend",
        "status": "running",
        "database": database_status,
        "timestamp": datetime.utcnow().isoformat() + "Z",
    })

@app.get("/requests")
def list_requests():
    try:
        with database_connection() as connection:
            cursor = connection.cursor(dictionary=True)
            cursor.execute(
                '''
                SELECT id, student_name, computer_number,
                       problem_description, priority, created_at
                FROM service_requests
                ORDER BY created_at DESC, id DESC
                '''
            )
            rows = cursor.fetchall()
            cursor.close()

        for row in rows:
            if row.get("created_at"):
                row["created_at"] = row["created_at"].isoformat()

        return jsonify({"success": True, "count": len(rows), "requests": rows})
    except Error as exc:
        return error_response(f"Database error: {exc}", 500)

@app.post("/requests")
def create_request():
    payload = request.get_json(silent=True) or {}

    student_name = str(payload.get("student_name", "")).strip()
    computer_number = str(payload.get("computer_number", "")).strip()
    problem_description = str(payload.get("problem_description", "")).strip()
    priority = str(payload.get("priority", "")).strip().lower()

    if not student_name:
        return error_response("Student name is required.", 400)
    if not computer_number:
        return error_response("Computer number is required.", 400)
    if not problem_description:
        return error_response("Problem description is required.", 400)
    if priority not in ALLOWED_PRIORITIES:
        return error_response("Priority must be low, medium or high.", 400)

    try:
        with database_connection() as connection:
            cursor = connection.cursor()
            cursor.execute(
                '''
                INSERT INTO service_requests
                (student_name, computer_number, problem_description, priority)
                VALUES (%s, %s, %s, %s)
                ''',
                (student_name, computer_number, problem_description, priority),
            )
            connection.commit()
            request_id = cursor.lastrowid
            cursor.close()

        return jsonify({
            "success": True,
            "message": "Service request created.",
            "id": request_id,
        }), 201
    except Error as exc:
        return error_response(f"Database error: {exc}", 500)

@app.errorhandler(404)
def not_found(_):
    return error_response("Endpoint not found.", 404)

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=APP_PORT, debug=False)
