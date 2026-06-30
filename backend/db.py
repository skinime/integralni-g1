import os
from contextlib import contextmanager
import mysql.connector

def get_connection():
    return mysql.connector.connect(
        host=os.getenv("DB_HOST", "localhost"),
        port=int(os.getenv("DB_PORT", "3306")),
        user=os.getenv("DB_USER", "student"),
        password=os.getenv("DB_PASSWORD", "student"),
        database=os.getenv("DB_NAME", "service_requests_db"),
        connection_timeout=5,
    )

@contextmanager
def database_connection():
    connection = get_connection()
    try:
        yield connection
    finally:
        if connection.is_connected():
            connection.close()
