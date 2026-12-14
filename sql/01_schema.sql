CREATE DATABASE IF NOT EXISTS pest_control
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE pest_control;

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(64) PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin','operations_manager','technician','client_admin','client_viewer') NOT NULL,
  account_status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS clients (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  code VARCHAR(50) NOT NULL UNIQUE,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sites (
  id VARCHAR(64) PRIMARY KEY,
  client_id VARCHAR(64) NOT NULL,
  name VARCHAR(150) NOT NULL,
  code VARCHAR(50) NOT NULL,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE,
  UNIQUE KEY uq_site_client_code (client_id, code)
);

CREATE TABLE IF NOT EXISTS buildings (
  id VARCHAR(64) PRIMARY KEY,
  client_id VARCHAR(64) NOT NULL,
  site_id VARCHAR(64) NOT NULL,
  name VARCHAR(150) NOT NULL,
  building_code VARCHAR(50) NOT NULL,
  address VARCHAR(255),
  total_floors INT NOT NULL DEFAULT 0,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE,
  FOREIGN KEY (site_id) REFERENCES sites(id) ON DELETE CASCADE,
  UNIQUE KEY uq_building_site_code (site_id, building_code)
);

CREATE TABLE IF NOT EXISTS floors (
  id VARCHAR(64) PRIMARY KEY,
  building_id VARCHAR(64) NOT NULL,
  floor_number INT NOT NULL,
  floor_name VARCHAR(100) NOT NULL,
  FOREIGN KEY (building_id) REFERENCES buildings(id) ON DELETE CASCADE,
  UNIQUE KEY uq_building_floor_number (building_id, floor_number)
);

CREATE TABLE IF NOT EXISTS traps (
  id VARCHAR(64) PRIMARY KEY,
  building_id VARCHAR(64) NOT NULL,
  floor_id VARCHAR(64) NOT NULL,
  rbs_code VARCHAR(50) NOT NULL,
  type VARCHAR(100),
  purpose VARCHAR(255),
  target_pest VARCHAR(150),
  location VARCHAR(255),
  status ENUM('active','inactive','damaged') NOT NULL DEFAULT 'active',
  capture_result VARCHAR(100),
  installation_date DATE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (building_id) REFERENCES buildings(id) ON DELETE CASCADE,
  FOREIGN KEY (floor_id) REFERENCES floors(id) ON DELETE CASCADE,
  UNIQUE KEY uq_floor_rbs_code (floor_id, rbs_code)
);

CREATE TABLE IF NOT EXISTS inspections (
  id VARCHAR(64) PRIMARY KEY,
  building_id VARCHAR(64) NOT NULL,
  floor_id VARCHAR(64) NOT NULL,
  trap_id VARCHAR(64) NOT NULL,
  technician_id VARCHAR(64) NOT NULL,
  inspection_date DATE NOT NULL,
  inspection_time TIME,
  poison_type VARCHAR(100),
  poison_brand VARCHAR(100),
  treatment_status ENUM('Completed','Pending','Not Required') NOT NULL DEFAULT 'Pending',
  cleaning_status ENUM('Cleaned','Not Cleaned') NOT NULL,
  bait_condition ENUM('Good','Consumed','Damaged','Expired') NOT NULL,
  rodent_activity ENUM('Yes','No','Low','Moderate','High') NOT NULL,
  observations TEXT,
  next_inspection_date DATE,
  before_photo LONGTEXT,
  after_photo LONGTEXT,
  status ENUM('Draft','Submitted') NOT NULL DEFAULT 'Submitted',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (building_id) REFERENCES buildings(id) ON DELETE CASCADE,
  FOREIGN KEY (floor_id) REFERENCES floors(id) ON DELETE CASCADE,
  FOREIGN KEY (trap_id) REFERENCES traps(id) ON DELETE CASCADE,
  FOREIGN KEY (technician_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS tasks (
  id VARCHAR(64) PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  building_id VARCHAR(64) NOT NULL,
  trap_id VARCHAR(64),
  technician_id VARCHAR(64),
  scheduled_date DATE,
  status ENUM('Planned','In Progress','Completed','Cancelled') NOT NULL DEFAULT 'Planned',
  notes TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (building_id) REFERENCES buildings(id) ON DELETE CASCADE,
  FOREIGN KEY (trap_id) REFERENCES traps(id) ON DELETE SET NULL,
  FOREIGN KEY (technician_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS floor_plans (
  id VARCHAR(64) PRIMARY KEY,
  building_id VARCHAR(64) NOT NULL,
  floor_id VARCHAR(64) NOT NULL,
  name VARCHAR(150),
  image LONGTEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (building_id) REFERENCES buildings(id) ON DELETE CASCADE,
  FOREIGN KEY (floor_id) REFERENCES floors(id) ON DELETE CASCADE,
  UNIQUE KEY uq_floor_plan (floor_id)
);

CREATE TABLE IF NOT EXISTS floor_plan_markers (
  id VARCHAR(64) PRIMARY KEY,
  floor_plan_id VARCHAR(64) NOT NULL,
  trap_id VARCHAR(64) NOT NULL,
  x_percent DECIMAL(6,3) NOT NULL,
  y_percent DECIMAL(6,3) NOT NULL,
  FOREIGN KEY (floor_plan_id) REFERENCES floor_plans(id) ON DELETE CASCADE,
  FOREIGN KEY (trap_id) REFERENCES traps(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_building_assignments (
  user_id VARCHAR(64) NOT NULL,
  building_id VARCHAR(64) NOT NULL,
  PRIMARY KEY (user_id, building_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (building_id) REFERENCES buildings(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_client_assignments (
  user_id VARCHAR(64) NOT NULL,
  client_id VARCHAR(64) NOT NULL,
  PRIMARY KEY (user_id, client_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
);
