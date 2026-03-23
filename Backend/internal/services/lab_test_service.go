package services

import (
	m "ai-clinic-system/internal/models"
	"ai-clinic-system/internal/repositories"
)

type LabTestService interface {
	AddLabTests(tests []m.LabTest) error
	GetTestsByVisitID(visitID int) ([]m.LabTest, error)
	GetAvailableTests() ([]m.LabTestMaster, error)
}


type labTestService struct {
	repo       repositories.LabTestRepository
	masterRepo repositories.MasterRepository
}

func NewLabTestService(repo repositories.LabTestRepository, masterRepo repositories.MasterRepository) LabTestService {
	return &labTestService{
		repo:       repo,
		masterRepo: masterRepo,
	}
}

func (s *labTestService) AddLabTests(tests []m.LabTest) error {
	for _, t := range tests {
		if err := s.repo.Create(&t); err != nil {
			return err
		}
	}
	return nil
}

func (s *labTestService) GetTestsByVisitID(visitID int) ([]m.LabTest, error) {
	return s.repo.GetByVisitID(visitID)
}

func (s *labTestService) GetAvailableTests() ([]m.LabTestMaster, error) {
	return s.masterRepo.GetAllLabTests()
}

