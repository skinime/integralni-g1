CREATE DATABASE IF NOT EXISTS service_requests_db;
USE service_requests_db;

CREATE TABLE IF NOT EXISTS service_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_name VARCHAR(150) NOT NULL,
  computer_number VARCHAR(50) NOT NULL,
  problem_description TEXT NOT NULL,
  priority ENUM('low','medium','high') NOT NULL DEFAULT 'medium',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO service_requests
(student_name, computer_number, problem_description, priority)
SELECT 'Demo Student', '50-01', 'Initial test request', 'low'
WHERE NOT EXISTS (
  SELECT 1 FROM service_requests
  WHERE student_name='Demo Student'
    AND computer_number='50-01'
    AND problem_description='Initial test request'
);
