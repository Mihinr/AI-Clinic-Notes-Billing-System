package main

import (
	"ai-clinic-system/internal/handlers"
	"ai-clinic-system/internal/repositories"
	"ai-clinic-system/internal/services"
	"ai-clinic-system/internal/utils"
	"fmt"
	"log"
	"net/http"
	"os"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

func main() {
	// Load .env
	_ = godotenv.Load()

	fmt.Println("AI Clinic Notes & Billing System Backend Starting...")

	// 1. Setup DB Connection Pool
	pool := repositories.ConnectPool()
	defer pool.Close()


	// 2. Initialize Repositories
	patientRepo := repositories.NewPatientRepository(pool)
	visitRepo := repositories.NewVisitRepository(pool)
	prescriptionRepo := repositories.NewPrescriptionRepository(pool)
	billingRepo := repositories.NewBillingRepository(pool)
	labTestRepo := repositories.NewLabTestRepository(pool)
	masterRepo := repositories.NewMasterRepository(pool)


	// 3. Initialize Services
	patientService := services.NewPatientService(patientRepo)
	visitService := services.NewVisitService(visitRepo)
	prescriptionService := services.NewPrescriptionService(prescriptionRepo)
	labTestService := services.NewLabTestService(labTestRepo, masterRepo)
	billingService := services.NewBillingService(billingRepo, prescriptionRepo, visitRepo, labTestRepo, masterRepo)

	parseService := services.NewParseService(visitRepo, prescriptionRepo, labTestRepo, masterRepo)

	masterService := services.NewMasterService(masterRepo)



	// 4. Initialize Handlers
	patientHandler := handlers.NewPatientHandler(patientService)
	visitHandler := handlers.NewVisitHandler(visitService)
	billingHandler := handlers.NewBillingHandler(billingService)
	prescriptionHandler := handlers.NewPrescriptionHandler(prescriptionService)
	labTestHandler := handlers.NewLabTestHandler(labTestService)
	parseHandler := handlers.NewParseHandler(parseService)
	masterHandler := handlers.NewMasterHandler(masterService)




	// 5. Setup Gin router
	r := gin.Default()

	// 5.5 Apply CORS middleware
	r.Use(utils.CORSMiddleware())


	// 6. Routes
	r.GET("/ping", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"message": "pong"})
	})

	patientGroup := r.Group("/patients")
	{
		patientGroup.POST("/", patientHandler.CreatePatientHandler)
		patientGroup.GET("/:id", patientHandler.GetPatientHandler)
		patientGroup.GET("/", patientHandler.GetPatientsHandler)
	}

	visitGroup := r.Group("/visits")
	{
		visitGroup.POST("/", visitHandler.CreateVisitHandler)
		visitGroup.GET("/", visitHandler.GetAllVisitsHandler)
		visitGroup.GET("/:id", visitHandler.GetVisitHandler)
		visitGroup.GET("/patient/:patient_id", visitHandler.GetPatientVisitsHandler)
	}

	billingGroup := r.Group("/billing")
	{
		billingGroup.POST("/", billingHandler.CreateBillHandler)
		billingGroup.GET("/visit/:visit_id", billingHandler.GetBillByVisitHandler)
	}

	prescriptionGroup := r.Group("/prescriptions")
	{
		prescriptionGroup.GET("/visit/:visit_id", prescriptionHandler.GetByVisitHandler)
	}

	labTestGroup := r.Group("/lab-tests")
	{
		labTestGroup.POST("/", labTestHandler.AddLabTestsHandler)
		labTestGroup.GET("/visit/:visit_id", labTestHandler.GetTestsByVisitHandler)
		labTestGroup.GET("/available", labTestHandler.GetAvailableTestsHandler)
	}

	r.POST("/parse-input", parseHandler.ParseInputHandler)
	r.POST("/save-analysis", parseHandler.SaveAnalysisHandler)
	r.POST("/transcribe", handlers.TranscribeAudioHandler)
	r.POST("/ai-suggestions", handlers.GetClinicalSuggestionsHandler)


	masterGroup := r.Group("/master")
	{
		masterGroup.GET("/autocomplete", masterHandler.AutocompleteHandler)
		masterGroup.GET("/drugs", masterHandler.GetAllDrugsHandler)
		masterGroup.POST("/drugs", masterHandler.CreateDrugHandler)
		masterGroup.POST("/variants", masterHandler.CreateVariantHandler)


		masterGroup.GET("/tests", masterHandler.GetAllLabTestsHandler)
		masterGroup.POST("/tests", masterHandler.CreateLabTestHandler)
		masterGroup.PUT("/tests/:id", masterHandler.UpdateLabTestHandler)
	}



	// 7. Start server
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	fmt.Printf("Server is running on port %s\n", port)
	if err := r.Run(":" + port); err != nil {
		log.Fatalf("Failed to run server: %v", err)
	}
}
