package services

import (
	"ai-clinic-system/internal/models"
	"ai-clinic-system/internal/repositories"
)

type VisitService interface {
	CreateVisit(visit *models.Visit) error
	GetVisit(id int) (*models.Visit, error)
	GetPatientVisits(patientID int) ([]models.Visit, error)
	GetAllVisits() ([]models.Visit, error)
}


type visitService struct {
	repo repositories.VisitRepository
}

func NewVisitService(repo repositories.VisitRepository) VisitService {
	return &visitService{repo: repo}
}

func (s *visitService) CreateVisit(visit *models.Visit) error {
	return s.repo.Create(visit)
}

func (s *visitService) GetVisit(id int) (*models.Visit, error) {
	return s.repo.GetByID(id)
}

func (s *visitService) GetPatientVisits(patientID int) ([]models.Visit, error) {
	return s.repo.GetByPatientID(patientID)
}

func (s *visitService) GetAllVisits() ([]models.Visit, error) {
	return s.repo.GetAll()
}

