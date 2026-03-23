package services

import (
	"ai-clinic-system/internal/models"
	"ai-clinic-system/internal/repositories"
)

type PatientService interface {
	CreatePatient(patient *models.Patient) error
	GetPatient(id int) (*models.Patient, error)
	GetPatients() ([]models.Patient, error)
}

type patientService struct {
	repo repositories.PatientRepository
}

func NewPatientService(repo repositories.PatientRepository) PatientService {
	return &patientService{repo: repo}
}

func (s *patientService) CreatePatient(patient *models.Patient) error {
	return s.repo.Create(patient)
}

func (s *patientService) GetPatient(id int) (*models.Patient, error) {
	return s.repo.GetByID(id)
}

func (s *patientService) GetPatients() ([]models.Patient, error) {
	return s.repo.GetAll()
}
