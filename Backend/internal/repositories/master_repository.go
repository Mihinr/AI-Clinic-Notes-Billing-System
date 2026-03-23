package repositories

import (
	"ai-clinic-system/internal/models"
	"context"

	"github.com/jackc/pgx/v5/pgxpool"

)

type MasterRepository interface {
	GetAllDrugs() ([]models.DrugMaster, error)
	CreateDrug(d *models.DrugMaster) (int, error)
	CreateVariant(v *models.DrugVariant) error
	GetAllLabTests() ([]models.LabTestMaster, error)
	CreateLabTest(t *models.LabTestMaster) error
	UpdateLabTest(t *models.LabTestMaster) error
	
	// Complex Lookups for AI
	MatchDrugVariant(drugName, strength string) (*models.DrugVariant, string, error)
	GetLabTestByName(name string) (*models.LabTestMaster, error)
	GetDrugVariantsByName(name string) ([]models.DrugVariant, error)
	SearchMaster(query string) (*models.AutocompleteResponse, error)
}



type masterRepository struct {
	pool *pgxpool.Pool
}

func NewMasterRepository(pool *pgxpool.Pool) MasterRepository {
	return &masterRepository{pool: pool}
}


func (r *masterRepository) GetAllDrugs() ([]models.DrugMaster, error) {
	// Nested Query to get variants (simplified for now, or using JSON build)
	rows, err := r.pool.Query(context.Background(), `
		SELECT dm.id, dm.drug_name, dv.id, dv.strength, dv.unit_price
		FROM drug_master dm
		LEFT JOIN drug_variants dv ON dm.id = dv.drug_id
		ORDER BY dm.drug_name
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	drugMap := make(map[int]*models.DrugMaster)
	for rows.Next() {
		var dID, vID *int
		var dName, vStrength *string
		var vPrice *float64
		
		if err := rows.Scan(&dID, &dName, &vID, &vStrength, &vPrice); err != nil {
			return nil, err
		}

		if _, exists := drugMap[*dID]; !exists {
			drugMap[*dID] = &models.DrugMaster{
				ID:       *dID,
				DrugName: *dName,
				Variants: []models.DrugVariant{},
			}
		}

		if vID != nil {
			drugMap[*dID].Variants = append(drugMap[*dID].Variants, models.DrugVariant{
				ID:        *vID,
				DrugID:    *dID,
				Strength:  *vStrength,
				UnitPrice: *vPrice,
			})
		}
	}

	result := []models.DrugMaster{}
	for _, v := range drugMap {
		result = append(result, *v)
	}
	return result, nil
}

func (r *masterRepository) CreateDrug(d *models.DrugMaster) (int, error) {
	var id int
	err := r.pool.QueryRow(context.Background(), "INSERT INTO drug_master (drug_name) VALUES ($1) RETURNING id", d.DrugName).Scan(&id)
	return id, err
}

func (r *masterRepository) CreateVariant(v *models.DrugVariant) error {
	query := `INSERT INTO drug_variants (drug_id, strength, unit_price) VALUES ($1, $2, $3) RETURNING id`
	return r.pool.QueryRow(context.Background(), query, v.DrugID, v.Strength, v.UnitPrice).Scan(&v.ID)
}

func (r *masterRepository) GetAllLabTests() ([]models.LabTestMaster, error) {
	rows, err := r.pool.Query(context.Background(), `SELECT id, test_name, price FROM lab_test_master`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var tests []models.LabTestMaster
	for rows.Next() {
		var t models.LabTestMaster
		if err := rows.Scan(&t.ID, &t.TestName, &t.Price); err != nil {
			return nil, err
		}
		tests = append(tests, t)
	}
	return tests, nil
}

func (r *masterRepository) CreateLabTest(t *models.LabTestMaster) error {
	query := `INSERT INTO lab_test_master (test_name, price) VALUES ($1, $2) RETURNING id`
	return r.pool.QueryRow(context.Background(), query, t.TestName, t.Price).Scan(&t.ID)
}

func (r *masterRepository) UpdateLabTest(t *models.LabTestMaster) error {
	query := `UPDATE lab_test_master SET test_name = $1, price = $2 WHERE id = $3`
	_, err := r.pool.Exec(context.Background(), query, t.TestName, t.Price, t.ID)
	return err
}

func (r *masterRepository) MatchDrugVariant(drugName, strength string) (*models.DrugVariant, string, error) {
    var dv models.DrugVariant
    var dName string
    
    // Fuzzy match by Drug Name and then Strength
    query := `
        SELECT dv.id, dv.drug_id, dv.strength, dv.unit_price, dm.drug_name
        FROM drug_variants dv
        JOIN drug_master dm ON dv.drug_id = dm.id
        WHERE dm.drug_name ILIKE $1 AND dv.strength ILIKE $2
        LIMIT 1
    `
    err := r.pool.QueryRow(context.Background(), query, drugName, "%"+strength+"%").Scan(&dv.ID, &dv.DrugID, &dv.Strength, &dv.UnitPrice, &dName)
    if err != nil {
        return nil, "", err
    }
    return &dv, dName, nil
}

func (r *masterRepository) GetLabTestByName(name string) (*models.LabTestMaster, error) {
	var t models.LabTestMaster
	query := `SELECT id, test_name, price FROM lab_test_master WHERE test_name ILIKE $1 LIMIT 1`
	err := r.pool.QueryRow(context.Background(), query, name).Scan(&t.ID, &t.TestName, &t.Price)
	if err != nil {
		return nil, err
	}
	return &t, nil
}

func (r *masterRepository) GetDrugVariantsByName(name string) ([]models.DrugVariant, error) {
	rows, err := r.pool.Query(context.Background(), `
		SELECT dv.id, dv.drug_id, dv.strength, dv.unit_price 
		FROM drug_variants dv
		JOIN drug_master dm ON dv.drug_id = dm.id
		WHERE dm.drug_name ILIKE $1
	`, name)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var variants []models.DrugVariant
	for rows.Next() {
		var v models.DrugVariant
		if err := rows.Scan(&v.ID, &v.DrugID, &v.Strength, &v.UnitPrice); err != nil {
			return nil, err
		}
		variants = append(variants, v)
	}
	return variants, nil
}

func (r *masterRepository) SearchMaster(query string) (*models.AutocompleteResponse, error) {
	resp := &models.AutocompleteResponse{
		Drugs: []models.DrugMaster{},
		Tests: []models.LabTestMaster{},
	}

	search := "%" + query + "%"

	// 1. Search Drugs with Variants
	rows, err := r.pool.Query(context.Background(), `
		SELECT dm.id, dm.drug_name, dv.id, dv.strength, dv.unit_price
		FROM drug_master dm
		LEFT JOIN drug_variants dv ON dm.id = dv.drug_id
		WHERE dm.drug_name ILIKE $1
		ORDER BY dm.drug_name
	`, search)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	drugMap := make(map[int]*models.DrugMaster)
	for rows.Next() {
		var dID, vID *int
		var dName, vStrength *string
		var vPrice *float64
		if err := rows.Scan(&dID, &dName, &vID, &vStrength, &vPrice); err == nil && dID != nil {
			if _, exists := drugMap[*dID]; !exists {
				drugMap[*dID] = &models.DrugMaster{ID: *dID, DrugName: *dName, Variants: []models.DrugVariant{}}
			}
			if vID != nil {
				drugMap[*dID].Variants = append(drugMap[*dID].Variants, models.DrugVariant{
					ID: *vID, DrugID: *dID, Strength: *vStrength, UnitPrice: *vPrice,
				})
			}
		}
	}
	for _, v := range drugMap {
		resp.Drugs = append(resp.Drugs, *v)
	}

	// 2. Search Lab Tests
	testRows, err := r.pool.Query(context.Background(), `
		SELECT id, test_name, price FROM lab_test_master WHERE test_name ILIKE $1
	`, search)
	if err != nil {
		return resp, nil // Or handle error
	}
	defer testRows.Close()

	for testRows.Next() {
		var t models.LabTestMaster
		if err := testRows.Scan(&t.ID, &t.TestName, &t.Price); err == nil {
			resp.Tests = append(resp.Tests, t)
		}
	}

	return resp, nil
}
