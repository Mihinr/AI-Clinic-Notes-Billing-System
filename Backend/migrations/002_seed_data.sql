TRUNCATE TABLE 
patients, drug_variants, drug_master, lab_test_master, 
visits, prescriptions, lab_tests, notes, billing 
RESTART IDENTITY CASCADE;

INSERT INTO patients (name, age, gender, phone) VALUES 
('John Doe', 45, 'Male', '555-0101'),
('Jane Smith', 32, 'Female', '555-0102'),
('Michael Ross', 28, 'Male', '555-0103'),
('Sarah Connor', 50, 'Female', '555-0104'),
('Robert Gray', 65, 'Male', '555-0105');

INSERT INTO drug_master (drug_name) VALUES 
('Paracetamol'),
('Amoxicillin'),
('Ibuprofen'),
('Metformin'),
('Atorvastatin'),
('Cetirizine'),
('Omeprazole'),
('Lisinopril'),
('Ciprofloxacin'),
('Aspirin');

INSERT INTO drug_variants (drug_id, strength, unit_price) VALUES
(1, '500mg', 0.50),
(1, '1000mg', 0.90),

(2, '250mg', 1.20),
(3, '400mg', 0.75),
(4, '500mg', 0.90),
(5, '20mg', 2.50),
(6, '10mg', 0.60),
(7, '20mg', 1.50),
(8, '10mg', 1.10),
(9, '500mg', 1.80),
(10, '81mg', 0.30);

INSERT INTO lab_test_master (test_name, price) VALUES 
('Full Blood Count (FBC)', 25.00),
('Lipid Profile', 45.00),
('Glycated Hemoglobin (HbA1c)', 30.00),
('Liver Function Test (LFT)', 50.00),
('Urine Full Report (UFR)', 15.00),
('Serum Creatinine', 20.00),
('Thyroid Profile', 60.00),
('Vitamin D Test', 85.00),
('Chest X-Ray', 40.00),
('ECG', 35.00);

INSERT INTO visits (patient_id, symptoms, consultation_fee) VALUES 
(1, 'Patient reported prolonged fatigue and occasional chest pain.', 50.00);
(2, 'Patient reported prolonged fatigue and occasional chest pain.', 50.00);

INSERT INTO prescriptions (visit_id, drug_variant_id, dosage, frequency, duration_days, price) VALUES 
(1, 6, '1 pill', 'Once daily (Night)', 30, 75.00), -- Atorvastatin 20mg
(1, 11, '1 pill', 'Once daily (Morning)', 30, 9.00); -- Aspirin 81mg

INSERT INTO lab_tests (visit_id, test_name, price) VALUES 
(1, 'Lipid Profile', 45.00),
(1, 'ECG', 35.00);

