package services

import (
	"ai-clinic-system/internal/ai"
	"ai-clinic-system/internal/models"
	"ai-clinic-system/internal/repositories"
)

type ParseService interface {
	ParseInput(input string) (models.ParseResponse, error)
	SaveAnalysis(visitID int, analysis models.ParseResponse) error
}

type parseService struct {
	visitRepo        repositories.VisitRepository
	prescriptionRepo repositories.PrescriptionRepository
	labTestRepo      repositories.LabTestRepository
	masterRepo       repositories.MasterRepository
}

func NewParseService(vRepo repositories.VisitRepository, pRepo repositories.PrescriptionRepository, ltRepo repositories.LabTestRepository, mRepo repositories.MasterRepository) ParseService {
	return &parseService{
		visitRepo:        vRepo,
		prescriptionRepo: pRepo,
		labTestRepo:      ltRepo,
		masterRepo:       mRepo,
	}
}

func (s *parseService) ParseInput(input string) (models.ParseResponse, error) {
	// 1. AI Parsing
	res, err := ai.ParseMedicalText(input)
	if err != nil {
		return res, err
	}

	// 2. Reconciliation Engine
	for i, drug := range res.Drugs {
		// Attempt A: Direct Variant Match (Name + Strength)
		if v, _, err := s.masterRepo.MatchDrugVariant(drug.Name, drug.Strength); err == nil {
			res.Drugs[i].Price = v.UnitPrice
			res.Drugs[i].InMaster = true
			res.Drugs[i].VariantID = v.ID
			res.Drugs[i].DrugFound = true
		} else {
			// Attempt B: Base Drug Match (Fetch all variants for user selection)
			if variants, err := s.masterRepo.GetDrugVariantsByName(drug.Name); err == nil && len(variants) > 0 {
				res.Drugs[i].DrugFound = true
				res.Drugs[i].AvailableVariants = variants
			} else {
				res.Drugs[i].DrugFound = false
			}
		}
	}

	// Tests Reconciliation
	for i, test := range res.LabTests {
		if m, err := s.masterRepo.GetLabTestByName(test.Name); err == nil {
			res.LabTests[i].Price = m.Price
			res.LabTests[i].InMaster = true
		}
	}

	return res, nil
}

func (s *parseService) SaveAnalysis(visitID int, analysis models.ParseResponse) error {
	// Atomic Save Logic
	for _, drug := range analysis.Drugs {
		p := models.Prescription{
			VisitID:       visitID,
			DrugVariantID: drug.VariantID,
			Dosage:        drug.Dosage,
			Frequency:     drug.Frequency,
			DurationDays:  drug.DurationDays,
			Price:         drug.Price,
		}

		if p.DrugVariantID > 0 {
			s.prescriptionRepo.Create(&p)
		}
	}

	for _, test := range analysis.LabTests {
		lt := models.LabTest{
			VisitID: visitID,
			Name:    test.Name,
			Price:   test.Price,
		}
		s.labTestRepo.Create(&lt)
	}

	if analysis.Notes != "" {
		s.visitRepo.UpdateSymptoms(visitID, analysis.Notes)
	}

	return nil
}
