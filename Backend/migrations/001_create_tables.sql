-- Drop everything cleanly
DROP TABLE IF EXISTS billing, notes, lab_tests, prescriptions, visits, patients, drug_variants, drug_master, lab_test_master CASCADE;

-- ======================
-- MASTER TABLES
-- ======================

CREATE TABLE drug_master (
    id SERIAL PRIMARY KEY,
    drug_name VARCHAR(255) NOT NULL
);

CREATE TABLE drug_variants (
    id SERIAL PRIMARY KEY,
    drug_id INT REFERENCES drug_master(id) ON DELETE CASCADE,
    strength VARCHAR(50) NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    UNIQUE (drug_id, strength)
);

CREATE TABLE lab_test_master (
    id SERIAL PRIMARY KEY,
    test_name VARCHAR(255) NOT NULL,
    price DECIMAL(10, 2) NOT NULL
);

-- ======================
-- PRIMARY ENTITIES
-- ======================

CREATE TABLE patients (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    age INT,
    gender VARCHAR(50),
    phone VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE visits (
    id SERIAL PRIMARY KEY,
    patient_id INT REFERENCES patients(id) ON DELETE CASCADE,
    visit_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    symptoms TEXT,
    consultation_fee DECIMAL(10, 2) DEFAULT 0.00
);

-- ======================
-- VISIT RELATED
-- ======================

CREATE TABLE prescriptions (
    id SERIAL PRIMARY KEY,
    visit_id INT REFERENCES visits(id) ON DELETE CASCADE,
    drug_variant_id INT REFERENCES drug_variants(id),
    dosage VARCHAR(100),
    frequency VARCHAR(100),
    duration_days INT,
    price DECIMAL(10, 2)
);

CREATE TABLE lab_tests (
    id SERIAL PRIMARY KEY,
    visit_id INT REFERENCES visits(id) ON DELETE CASCADE,
    test_name VARCHAR(255),
    price DECIMAL(10, 2)
);

CREATE TABLE notes (
    id SERIAL PRIMARY KEY,
    visit_id INT REFERENCES visits(id) ON DELETE CASCADE,
    note_text TEXT
);

CREATE TABLE billing (
    id SERIAL PRIMARY KEY,
    visit_id INT REFERENCES visits(id) ON DELETE CASCADE,
    drugs_total DECIMAL(10, 2) DEFAULT 0.00,
    tests_total DECIMAL(10, 2) DEFAULT 0.00,
    consultation_fee DECIMAL(10, 2) DEFAULT 0.00,
    total_amount DECIMAL(10, 2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);