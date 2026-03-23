package handlers

import (
	"ai-clinic-system/internal/models"
	"ai-clinic-system/internal/services"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
)

type LabTestHandler interface {
	AddLabTestsHandler(c *gin.Context)
	GetTestsByVisitHandler(c *gin.Context)
	GetAvailableTestsHandler(c *gin.Context)
}

type labTestHandler struct {
	service services.LabTestService
}

func NewLabTestHandler(service services.LabTestService) LabTestHandler {
	return &labTestHandler{service: service}
}

func (h *labTestHandler) AddLabTestsHandler(c *gin.Context) {
	var tests []models.LabTest
	if err := c.ShouldBindJSON(&tests); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := h.service.AddLabTests(tests); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"message": "Lab tests added successfully"})
}

func (h *labTestHandler) GetTestsByVisitHandler(c *gin.Context) {
	visitIDStr := c.Param("visit_id")
	visitID, err := strconv.Atoi(visitIDStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid Visit ID"})
		return
	}

	tests, err := h.service.GetTestsByVisitID(visitID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, tests)
}

func (h *labTestHandler) GetAvailableTestsHandler(c *gin.Context) {
	tests, err := h.service.GetAvailableTests()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, tests)
}
