package models

import "time"

type Visit struct {
	ID              int       `json:"id"`
	PatientID       int       `json:"patient_id"`
	PatientName     string    `json:"patient_name"`
	VisitDate       time.Time `json:"visit_date"`

	Symptoms        string    `json:"symptoms"`
	ConsultationFee float64   `json:"consultation_fee"`
}
