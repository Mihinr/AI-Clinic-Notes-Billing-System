package handlers

import (
	"ai-clinic-system/internal/models"
	"ai-clinic-system/internal/services"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
)

type PatientHandler interface {
	CreatePatientHandler(c *gin.Context)
	GetPatientHandler(c *gin.Context)
	GetPatientsHandler(c *gin.Context)
}

type patientHandler struct {
	service services.PatientService
}

func NewPatientHandler(service services.PatientService) PatientHandler {
	return &patientHandler{service: service}
}

func (h *patientHandler) CreatePatientHandler(c *gin.Context) {
	var patient models.Patient
	if err := c.ShouldBindJSON(&patient); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := h.service.CreatePatient(&patient); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, patient)
}

func (h *patientHandler) GetPatientHandler(c *gin.Context) {
	idStr := c.Param("id")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID"})
		return
	}

	patient, err := h.service.GetPatient(id)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Patient not found"})
		return
	}

	c.JSON(http.StatusOK, patient)
}

func (h *patientHandler) GetPatientsHandler(c *gin.Context) {
	patients, err := h.service.GetPatients()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, patients)
}
