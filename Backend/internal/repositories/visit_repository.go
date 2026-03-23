package repositories

import (
	"ai-clinic-system/internal/models"
	"context"
	"fmt"


	"github.com/jackc/pgx/v5/pgxpool"

)

type VisitRepository interface {
	Create(visit *models.Visit) error
	GetByID(id int) (*models.Visit, error)
	GetByPatientID(patientID int) ([]models.Visit, error)
	UpdateSymptoms(id int, symptoms string) error
	GetAll() ([]models.Visit, error)
}



type visitRepository struct {
	pool *pgxpool.Pool
}

func NewVisitRepository(pool *pgxpool.Pool) VisitRepository {
	return &visitRepository{pool: pool}
}


func (r *visitRepository) Create(visit *models.Visit) error {
	query := `INSERT INTO visits (patient_id, symptoms, consultation_fee) VALUES ($1, $2, $3) RETURNING id, visit_date`
	return r.pool.QueryRow(context.Background(), query, visit.PatientID, visit.Symptoms, visit.ConsultationFee).Scan(&visit.ID, &visit.VisitDate)
}

func (r *visitRepository) GetByID(id int) (*models.Visit, error) {
	var v models.Visit
	query := `SELECT v.id, v.patient_id, p.name as patient_name, v.visit_date, v.symptoms, v.consultation_fee 
			  FROM visits v 
			  JOIN patients p ON v.patient_id = p.id 
			  WHERE v.id = $1`
	err := r.pool.QueryRow(context.Background(), query, id).Scan(&v.ID, &v.PatientID, &v.PatientName, &v.VisitDate, &v.Symptoms, &v.ConsultationFee)
	if err != nil {
		fmt.Printf("GetByID Error: %v\n", err)
		return nil, err
	}

	return &v, nil
}


func (r *visitRepository) GetByPatientID(patientID int) ([]models.Visit, error) {
	rows, err := r.pool.Query(context.Background(), `SELECT id, patient_id, visit_date, symptoms, consultation_fee FROM visits WHERE patient_id = $1`, patientID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	visits := []models.Visit{}

	for rows.Next() {
		var v models.Visit
		if err := rows.Scan(&v.ID, &v.PatientID, &v.VisitDate, &v.Symptoms, &v.ConsultationFee); err != nil {
			return nil, err
		}
		visits = append(visits, v)
	}
	return visits, nil
}
func (r *visitRepository) UpdateSymptoms(id int, symptoms string) error {
	query := `UPDATE visits SET symptoms = $1 WHERE id = $2`
	_, err := r.pool.Exec(context.Background(), query, symptoms, id)
	return err
}
func (r *visitRepository) GetAll() ([]models.Visit, error) {
	query := `SELECT v.id, v.patient_id, p.name as patient_name, v.visit_date, v.symptoms, v.consultation_fee 
			  FROM visits v 
			  JOIN patients p ON v.patient_id = p.id 
			  ORDER BY v.visit_date DESC`
	rows, err := r.pool.Query(context.Background(), query)
	if err != nil {
		fmt.Printf("GetAll Query Error: %v\n", err)
		return nil, err
	}
	defer rows.Close()

	visits := []models.Visit{}

	for rows.Next() {
		var v models.Visit
		if err := rows.Scan(&v.ID, &v.PatientID, &v.PatientName, &v.VisitDate, &v.Symptoms, &v.ConsultationFee); err != nil {
			fmt.Printf("GetAll Scan Error: %v\n", err)
			return nil, err
		}
		visits = append(visits, v)
	}

	return visits, nil
}

