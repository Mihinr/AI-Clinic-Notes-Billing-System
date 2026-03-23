package repositories

import (
	"ai-clinic-system/internal/models"
	"context"
	"fmt"


	"github.com/jackc/pgx/v5/pgxpool"

)

type PatientRepository interface {
	Create(patient *models.Patient) error
	GetByID(id int) (*models.Patient, error)
	GetAll() ([]models.Patient, error)
}

type patientRepository struct {
	pool *pgxpool.Pool
}

func NewPatientRepository(pool *pgxpool.Pool) PatientRepository {
	return &patientRepository{pool: pool}
}


func (r *patientRepository) Create(patient *models.Patient) error {
	query := `INSERT INTO patients (name, age, gender, phone) VALUES ($1, $2, $3, $4) RETURNING id, created_at`
	return r.pool.QueryRow(context.Background(), query, patient.Name, patient.Age, patient.Gender, patient.Phone).Scan(&patient.ID, &patient.CreatedAt)
}

func (r *patientRepository) GetByID(id int) (*models.Patient, error) {
	var p models.Patient
	query := `SELECT id, name, age, gender, phone, created_at FROM patients WHERE id = $1`
	err := r.pool.QueryRow(context.Background(), query, id).Scan(&p.ID, &p.Name, &p.Age, &p.Gender, &p.Phone, &p.CreatedAt)
	if err != nil {
		return nil, err
	}
	return &p, nil
}

func (r *patientRepository) GetAll() ([]models.Patient, error) {
	rows, err := r.pool.Query(context.Background(), `SELECT id, name, age, gender, phone, created_at FROM patients`)
	if err != nil {
		fmt.Printf("GetAll Patients Query Error: %v\n", err)
		return nil, err
	}

	defer rows.Close()

	var patients []models.Patient
	for rows.Next() {
		var p models.Patient
		if err := rows.Scan(&p.ID, &p.Name, &p.Age, &p.Gender, &p.Phone, &p.CreatedAt); err != nil {
			fmt.Printf("GetAll Patients Scan Error: %v\n", err)
			return nil, err
		}

		patients = append(patients, p)
	}
	return patients, nil
}
