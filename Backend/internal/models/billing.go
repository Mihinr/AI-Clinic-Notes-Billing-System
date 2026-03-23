package models

import "time"

type Billing struct {
	ID              int       `json:"id"`
	VisitID         int       `json:"visit_id"`
	DrugsTotal      float64   `json:"drugs_total"`
	TestsTotal      float64   `json:"tests_total"`
	ConsultationFee float64   `json:"consultation_fee"`
	TotalAmount     float64   `json:"total_amount"`
	CreatedAt       time.Time `json:"created_at"`
}
