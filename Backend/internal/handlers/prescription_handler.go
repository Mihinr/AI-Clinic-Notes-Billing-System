package handlers

import (
	"ai-clinic-system/internal/services"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
)

type PrescriptionHandler interface {
	GetByVisitHandler(c *gin.Context)
}

type prescriptionHandler struct {
	service services.PrescriptionService
}

func NewPrescriptionHandler(service services.PrescriptionService) PrescriptionHandler {
	return &prescriptionHandler{service: service}
}

func (h *prescriptionHandler) GetByVisitHandler(c *gin.Context) {
	visitIDStr := c.Param("visit_id")
	visitID, err := strconv.Atoi(visitIDStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid Visit ID"})
		return
	}

	prescriptions, err := h.service.GetPrescriptionsByVisitID(visitID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, prescriptions)
}
