package handlers

import (
	"ai-clinic-system/internal/models"
	"ai-clinic-system/internal/services"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
)

type VisitHandler interface {
	CreateVisitHandler(c *gin.Context)
	GetVisitHandler(c *gin.Context)
	GetPatientVisitsHandler(c *gin.Context)
	GetAllVisitsHandler(c *gin.Context)
}


type visitHandler struct {
	service services.VisitService
}

func NewVisitHandler(service services.VisitService) VisitHandler {
	return &visitHandler{service: service}
}

func (h *visitHandler) CreateVisitHandler(c *gin.Context) {
	var visit models.Visit
	if err := c.ShouldBindJSON(&visit); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// --- Server-Side Validation ---
	if visit.PatientID <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "A valid patient must be selected."})
		return
	}
	if visit.ConsultationFee < 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Consultation fee cannot be negative."})
		return
	}
	if visit.ConsultationFee > 100000 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Consultation fee exceeds the maximum allowed limit ($100,000)."})
		return
	}

	if err := h.service.CreateVisit(&visit); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, visit)
}

func (h *visitHandler) GetVisitHandler(c *gin.Context) {
	idStr := c.Param("id")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID"})
		return
	}

	visit, err := h.service.GetVisit(id)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Visit not found"})
		return
	}

	c.JSON(http.StatusOK, visit)
}

func (h *visitHandler) GetPatientVisitsHandler(c *gin.Context) {
	patientIDStr := c.Param("patient_id")
	patientID, err := strconv.Atoi(patientIDStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid Patient ID"})
		return
	}

	visits, err := h.service.GetPatientVisits(patientID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, visits)
}
func (h *visitHandler) GetAllVisitsHandler(c *gin.Context) {
	visits, err := h.service.GetAllVisits()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, visits)
}
