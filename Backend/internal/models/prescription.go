package models

type Prescription struct {
	ID            int     `json:"id"`
	VisitID       int     `json:"visit_id"`
	DrugVariantID int     `json:"drug_variant_id"`
	DrugName      string  `json:"drug_name"` // Joined from master
	Strength      string  `json:"strength"`  // Joined from variants
	Dosage        string  `json:"dosage"`
	Frequency     string  `json:"frequency"`
	DurationDays  int     `json:"duration_days"`
	Price         float64 `json:"price"`
}
