package handlers

import (
	"ai-clinic-system/internal/models"
	"ai-clinic-system/internal/services"
	"net/http"

	"github.com/gin-gonic/gin"
)

type MasterHandler interface {
	GetAllDrugsHandler(c *gin.Context)
	CreateDrugHandler(c *gin.Context)
	CreateVariantHandler(c *gin.Context)
	GetAllLabTestsHandler(c *gin.Context)
	CreateLabTestHandler(c *gin.Context)
	UpdateLabTestHandler(c *gin.Context)
	AutocompleteHandler(c *gin.Context)
}

type masterHandler struct {
	service services.MasterService
}

func NewMasterHandler(service services.MasterService) MasterHandler {
	return &masterHandler{service: service}
}

func (h *masterHandler) GetAllDrugsHandler(c *gin.Context) {
	drugs, err := h.service.GetAllDrugs()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, drugs)
}

func (h *masterHandler) CreateDrugHandler(c *gin.Context) {
	var d models.DrugMaster
	if err := c.ShouldBindJSON(&d); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	id, err := h.service.CreateDrug(&d)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	d.ID = id
	c.JSON(http.StatusCreated, d)
}

func (h *masterHandler) CreateVariantHandler(c *gin.Context) {
	var v models.DrugVariant
	if err := c.ShouldBindJSON(&v); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if err := h.service.CreateVariant(&v); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, v)
}

func (h *masterHandler) GetAllLabTestsHandler(c *gin.Context) {
	tests, err := h.service.GetAllLabTests()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, tests)
}

func (h *masterHandler) CreateLabTestHandler(c *gin.Context) {
	var t models.LabTestMaster
	if err := c.ShouldBindJSON(&t); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if err := h.service.CreateLabTest(&t); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, t)
}

func (h *masterHandler) UpdateLabTestHandler(c *gin.Context) {
	var t models.LabTestMaster
	if err := c.ShouldBindJSON(&t); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if err := h.service.UpdateLabTest(&t); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, t)
}

func (h *masterHandler) AutocompleteHandler(c *gin.Context) {
	q := c.Query("q")
	if q == "" {
		c.JSON(http.StatusOK, models.AutocompleteResponse{Drugs: []models.DrugMaster{}, Tests: []models.LabTestMaster{}})
		return
	}
	res, err := h.service.SearchMaster(q)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, res)
}
