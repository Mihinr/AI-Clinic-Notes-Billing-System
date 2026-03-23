package repositories

import (
	"ai-clinic-system/internal/models"
	"context"

	"github.com/jackc/pgx/v5/pgxpool"

)

type BillingRepository interface {
	Create(billing *models.Billing) error
	GetByVisitID(visitID int) (*models.Billing, error)
}

type billingRepository struct {
	pool *pgxpool.Pool
}

func NewBillingRepository(pool *pgxpool.Pool) BillingRepository {
	return &billingRepository{pool: pool}
}


func (r *billingRepository) Create(billing *models.Billing) error {
	query := `INSERT INTO billing (visit_id, drugs_total, tests_total, consultation_fee, total_amount) 
	          VALUES ($1, $2, $3, $4, $5) RETURNING id, created_at`
	return r.pool.QueryRow(context.Background(), query, billing.VisitID, billing.DrugsTotal, billing.TestsTotal, billing.ConsultationFee, billing.TotalAmount).Scan(&billing.ID, &billing.CreatedAt)
}

func (r *billingRepository) GetByVisitID(visitID int) (*models.Billing, error) {
	var b models.Billing
	query := `SELECT id, visit_id, drugs_total, tests_total, consultation_fee, total_amount, created_at FROM billing WHERE visit_id = $1`
	err := r.pool.QueryRow(context.Background(), query, visitID).Scan(&b.ID, &b.VisitID, &b.DrugsTotal, &b.TestsTotal, &b.ConsultationFee, &b.TotalAmount, &b.CreatedAt)
	if err != nil {
		return nil, err
	}
	return &b, nil
}
