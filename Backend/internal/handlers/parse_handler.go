package handlers

import (
	"ai-clinic-system/internal/models"
	"ai-clinic-system/internal/services"
	"net/http"

	"github.com/gin-gonic/gin"
)

type ParseHandler interface {
	ParseInputHandler(c *gin.Context)
	SaveAnalysisHandler(c *gin.Context)
}


type parseHandler struct {
	service services.ParseService
}

func NewParseHandler(service services.ParseService) ParseHandler {
	return &parseHandler{service: service}
}

func (h *parseHandler) ParseInputHandler(c *gin.Context) {
	var req models.ParseRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	res, err := h.service.ParseInput(req.Text)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, res)
}

func (h *parseHandler) SaveAnalysisHandler(c *gin.Context) {
	var req struct {
		VisitID  int                  `json:"visit_id"`
		Analysis models.ParseResponse `json:"analysis"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := h.service.SaveAnalysis(req.VisitID, req.Analysis); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Analysis saved successfully"})
}

