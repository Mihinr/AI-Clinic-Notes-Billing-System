package models

type ParseRequest struct {
	VisitID int    `json:"visit_id"`
	Text    string `json:"text" binding:"required"`
}

type ParseResponse struct {
	Drugs          []StructuredDrug    `json:"drugs"`
	LabTests       []StructuredTest    `json:"lab_tests"`
	Notes          string              `json:"notes"`
	MeaningfulData bool                `json:"meaningful_data"`
}

type StructuredDrug struct {
	Name              string        `json:"name"`
	Strength          string        `json:"strength"`
	Dosage            string        `json:"dosage"`
	Frequency         string        `json:"frequency"`
	DurationDays      int           `json:"duration_days"`
	Price             float64       `json:"price"`
	InMaster          bool          `json:"in_master"`
	VariantID         int           `json:"variant_id"`
	DrugFound         bool          `json:"drug_found"`      // Specific Base drug matched?
	AvailableVariants []DrugVariant `json:"available_variants,omitempty"`
}

type StructuredTest struct {
	Name     string  `json:"name"`
	Price    float64 `json:"price"`
	InMaster bool    `json:"in_master"`
}

type SuggestedItem struct {
	Name   string `json:"name"`
	Reason string `json:"reason"`
}

type ClinicalSuggestions struct {
	SuggestedDrugs []SuggestedItem `json:"suggested_drugs"`
	SuggestedTests []SuggestedItem `json:"suggested_tests"`
	Advice         []string        `json:"advice"`
}
