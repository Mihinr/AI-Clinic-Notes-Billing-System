package models

import "time"

type Patient struct {
	ID        int       `json:"id"`
	Name      string    `json:"name"`
	Age       *int      `json:"age"`
	Gender    *string   `json:"gender"`
	Phone     *string   `json:"phone"`
	CreatedAt time.Time `json:"created_at"`

}

type LabTest struct {
	ID      int     `json:"id"`
	VisitID int     `json:"visit_id"`
	Name    string  `json:"test_name"`
	Price   float64 `json:"price"`
}

