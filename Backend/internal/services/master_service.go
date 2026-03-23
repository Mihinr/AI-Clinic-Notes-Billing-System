package services

import (
	"ai-clinic-system/internal/models"
	"ai-clinic-system/internal/repositories"
)

type MasterService interface {
	GetAllDrugs() ([]models.DrugMaster, error)
	CreateDrug(d *models.DrugMaster) (int, error)
	CreateVariant(v *models.DrugVariant) error
	GetAllLabTests() ([]models.LabTestMaster, error)
	CreateLabTest(t *models.LabTestMaster) error
	UpdateLabTest(t *models.LabTestMaster) error
	SearchMaster(query string) (*models.AutocompleteResponse, error)
}

type masterService struct {
	repo repositories.MasterRepository
}

func NewMasterService(repo repositories.MasterRepository) MasterService {
	return &masterService{repo: repo}
}

func (s *masterService) GetAllDrugs() ([]models.DrugMaster, error) {
	return s.repo.GetAllDrugs()
}

func (s *masterService) CreateDrug(d *models.DrugMaster) (int, error) {
	return s.repo.CreateDrug(d)
}

func (s *masterService) CreateVariant(v *models.DrugVariant) error {
	return s.repo.CreateVariant(v)
}

func (s *masterService) GetAllLabTests() ([]models.LabTestMaster, error) {
	return s.repo.GetAllLabTests()
}

func (s *masterService) CreateLabTest(t *models.LabTestMaster) error {
	return s.repo.CreateLabTest(t)
}

func (s *masterService) UpdateLabTest(t *models.LabTestMaster) error {
	return s.repo.UpdateLabTest(t)
}

func (s *masterService) SearchMaster(query string) (*models.AutocompleteResponse, error) {
	return s.repo.SearchMaster(query)
}
