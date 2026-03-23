package handlers

import (
	"ai-clinic-system/internal/models"
	"ai-clinic-system/internal/services"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
)

type BillingHandler interface {
	CreateBillHandler(c *gin.Context)
	GetBillByVisitHandler(c *gin.Context)
}

type billingHandler struct {
	service services.BillingService
}

func NewBillingHandler(service services.BillingService) BillingHandler {
	return &billingHandler{service: service}
}

func (h *billingHandler) CreateBillHandler(c *gin.Context) {
	var billing models.Billing
	if err := c.ShouldBindJSON(&billing); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Calculate total amount if not provided
	if billing.TotalAmount == 0 {
		total, err := h.service.CalculateTotal(billing.VisitID)
		if err == nil {
			billing.TotalAmount = total
		}
	}

	if err := h.service.CreateBill(&billing); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, billing)
}

func (h *billingHandler) GetBillByVisitHandler(c *gin.Context) {
	visitIDStr := c.Param("visit_id")
	visitID, err := strconv.Atoi(visitIDStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid Visit ID"})
		return
	}

	billing, err := h.service.GetOrCreateBill(visitID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to generate bill: " + err.Error()})
		return
	}

	c.JSON(http.StatusOK, billing)

}
