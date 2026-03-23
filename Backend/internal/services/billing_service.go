package services

import (
	"ai-clinic-system/internal/models"
	"ai-clinic-system/internal/repositories"
)

type BillingService interface {
	CreateBill(billing *models.Billing) error
	GetBillByVisitID(visitID int) (*models.Billing, error)
	GetOrCreateBill(visitID int) (*models.Billing, error)
	CalculateTotal(visitID int) (float64, error)

}

type billingService struct {
	repo             repositories.BillingRepository
	prescriptionRepo repositories.PrescriptionRepository
	visitRepo        repositories.VisitRepository
	labTestRepo      repositories.LabTestRepository
	masterRepo       repositories.MasterRepository
}


func NewBillingService(repo repositories.BillingRepository, prescriptionRepo repositories.PrescriptionRepository, visitRepo repositories.VisitRepository, labTestRepo repositories.LabTestRepository, masterRepo repositories.MasterRepository) BillingService {
	return &billingService{
		repo:             repo,
		prescriptionRepo: prescriptionRepo,
		visitRepo:        visitRepo,
		labTestRepo:      labTestRepo,
		masterRepo:       masterRepo,
	}
}



func (s *billingService) CreateBill(billing *models.Billing) error {
	return s.repo.Create(billing)
}

func (s *billingService) GetBillByVisitID(visitID int) (*models.Billing, error) {
	return s.repo.GetByVisitID(visitID)
}

func (s *billingService) CalculateTotal(visitID int) (float64, error) {
	// 1. Get visit for consultation fee
	visit, err := s.visitRepo.GetByID(visitID)
	if err != nil {
		return 0, err
	}

	// 2. Get prescriptions for drugs total
	prescriptions, err := s.prescriptionRepo.GetByVisitID(visitID)
	if err != nil {
		return 0, err
	}

	drugsTotal := 0.0
	for _, p := range prescriptions {
		drugsTotal += p.Price
	}

	// 3. Tests total
	labTests, err := s.labTestRepo.GetByVisitID(visitID)
	if err != nil {
		return 0, err
	}

	testsTotal := 0.0
	for _, t := range labTests {
		testsTotal += t.Price
	}

	total := visit.ConsultationFee + drugsTotal + testsTotal
	return total, nil
}

func (s *billingService) GetOrCreateBill(visitID int) (*models.Billing, error) {
	// 1. Get latest visit data
	visit, err := s.visitRepo.GetByID(visitID)
	if err != nil {
		return nil, err
	}

	// 2. Refresh Prescription Prices (Self-healing)
	prescriptions, err := s.prescriptionRepo.GetByVisitID(visitID)
	if err == nil {
		pTotal := 0.0
		for i, p := range prescriptions {
			if p.Price == 0 {
				if dv, _, err := s.masterRepo.MatchDrugVariant(p.DrugName, p.Strength); err == nil {
					prescriptions[i].Price = dv.UnitPrice
				}
			}
			pTotal += prescriptions[i].Price
		}
		
		// 3. Refresh Lab Test Prices
		labTests, err := s.labTestRepo.GetByVisitID(visitID)
		tTotal := 0.0
		if err == nil {
			for i, t := range labTests {
				if t.Price == 0 {
					if tm, err := s.masterRepo.GetLabTestByName(t.Name); err == nil {
						labTests[i].Price = tm.Price
					}
				}
				tTotal += labTests[i].Price
			}
		}

		// 4. Update or Create the Bill
		total := visit.ConsultationFee + pTotal + tTotal
		
		existingBill, err := s.repo.GetByVisitID(visitID)
		if err == nil {
			// Update existing bill with new totals
			existingBill.DrugsTotal = pTotal
			existingBill.TestsTotal = tTotal
			existingBill.ConsultationFee = visit.ConsultationFee
			existingBill.TotalAmount = total
			return existingBill, nil
		}

		// Create new
		newBill := &models.Billing{
			VisitID:         visitID,
			ConsultationFee: visit.ConsultationFee,
			DrugsTotal:      pTotal,
			TestsTotal:      tTotal,
			TotalAmount:     total,
		}
		s.repo.Create(newBill)
		return newBill, nil
	}

	return nil, err
}
