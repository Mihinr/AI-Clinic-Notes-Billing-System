package repositories

import (
	"ai-clinic-system/internal/models"
	"context"

	"github.com/jackc/pgx/v5/pgxpool"

)

type PrescriptionRepository interface {
	Create(p *models.Prescription) error
	GetByVisitID(visitID int) ([]models.Prescription, error)
}

type prescriptionRepository struct {
	pool *pgxpool.Pool
}

func NewPrescriptionRepository(pool *pgxpool.Pool) PrescriptionRepository {
	return &prescriptionRepository{pool: pool}
}


func (r *prescriptionRepository) Create(p *models.Prescription) error {
	query := `INSERT INTO prescriptions (visit_id, drug_variant_id, dosage, frequency, duration_days, price) 
	          VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`
	return r.pool.QueryRow(context.Background(), query, p.VisitID, p.DrugVariantID, p.Dosage, p.Frequency, p.DurationDays, p.Price).Scan(&p.ID)
}

func (r *prescriptionRepository) GetByVisitID(visitID int) ([]models.Prescription, error) {
	// Join with master catalog to get names/strength
	query := `
		SELECT 
			p.id, 
			p.visit_id, 
			p.drug_variant_id, 
			dm.drug_name, 
			dv.strength, 
			p.dosage, 
			p.frequency, 
			p.duration_days, 
			p.price 
		FROM prescriptions p
		JOIN drug_variants dv ON p.drug_variant_id = dv.id
		JOIN drug_master dm ON dv.drug_id = dm.id
		WHERE p.visit_id = $1
	`
	rows, err := r.pool.Query(context.Background(), query, visitID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	ps := []models.Prescription{}
	for rows.Next() {
		var p models.Prescription
		if err := rows.Scan(&p.ID, &p.VisitID, &p.DrugVariantID, &p.DrugName, &p.Strength, &p.Dosage, &p.Frequency, &p.DurationDays, &p.Price); err != nil {
			return nil, err
		}
		ps = append(ps, p)
	}
	return ps, nil
}
