package services

import (
	"ai-clinic-system/internal/models"
	"ai-clinic-system/internal/repositories"
)

type PrescriptionService interface {
	AddPrescriptions(prescriptions []models.Prescription) error
	GetPrescriptionsByVisitID(visitID int) ([]models.Prescription, error)
}

type prescriptionService struct {
	repo repositories.PrescriptionRepository
}

func NewPrescriptionService(repo repositories.PrescriptionRepository) PrescriptionService {
	return &prescriptionService{repo: repo}
}

func (s *prescriptionService) AddPrescriptions(prescriptions []models.Prescription) error {
	for _, p := range prescriptions {
		if err := s.repo.Create(&p); err != nil {
			return err
		}
	}
	return nil
}

func (s *prescriptionService) GetPrescriptionsByVisitID(visitID int) ([]models.Prescription, error) {
	return s.repo.GetByVisitID(visitID)
}
