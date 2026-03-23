package repositories

import (
	m "ai-clinic-system/internal/models"
	"context"

	"github.com/jackc/pgx/v5/pgxpool"

)

var _ = m.Patient{}

type LabTestRepository interface {

	Create(lt *m.LabTest) error
	GetByVisitID(visitID int) ([]m.LabTest, error)
}

type labTestRepository struct {
	pool *pgxpool.Pool
}

func NewLabTestRepository(pool *pgxpool.Pool) LabTestRepository {
	return &labTestRepository{pool: pool}
}


func (r *labTestRepository) Create(lt *m.LabTest) error {
	query := `INSERT INTO lab_tests (visit_id, test_name, price) VALUES ($1, $2, $3) RETURNING id`
	return r.pool.QueryRow(context.Background(), query, lt.VisitID, lt.Name, lt.Price).Scan(&lt.ID)
}

func (r *labTestRepository) GetByVisitID(visitID int) ([]m.LabTest, error) {
	rows, err := r.pool.Query(context.Background(), `SELECT id, visit_id, test_name, price FROM lab_tests WHERE visit_id = $1`, visitID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	tests := []m.LabTest{}
	for rows.Next() {

		var t m.LabTest
		if err := rows.Scan(&t.ID, &t.VisitID, &t.Name, &t.Price); err != nil {
			return nil, err
		}
		tests = append(tests, t)
	}
	return tests, nil
}

