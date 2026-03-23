package models

type DrugMaster struct {
	ID        int           `json:"id"`
	DrugName  string        `json:"drug_name"`
	Variants  []DrugVariant `json:"variants,omitempty"`
}

type DrugVariant struct {
	ID        int     `json:"id"`
	DrugID    int     `json:"drug_id"`
	Strength  string  `json:"strength"`
	UnitPrice float64 `json:"unit_price"`
}

type LabTestMaster struct {
	ID       int     `json:"id"`
	TestName string  `json:"test_name"`
	Price    float64 `json:"price"`
}

type AutocompleteResponse struct {
	Drugs []DrugMaster      `json:"drugs"`
	Tests []LabTestMaster `json:"tests"`
}
