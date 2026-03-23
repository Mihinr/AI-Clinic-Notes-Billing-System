package handlers

import (
	"ai-clinic-system/internal/ai"
	"ai-clinic-system/internal/models"
	"net/http"

	"github.com/gin-gonic/gin"
)

func TranscribeAudioHandler(c *gin.Context) {
	file, header, err := c.Request.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "audio file is required"})
		return
	}
	defer file.Close()

	text, err := ai.TranscribeAudio(file, header.Filename)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"text": text})
}

func GetClinicalSuggestionsHandler(c *gin.Context) {
	var currentData models.ParseResponse
	if err := c.ShouldBindJSON(&currentData); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid visit data"})
		return
	}

	suggestions, err := ai.GetClinicalSuggestions(currentData)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, suggestions)
}
