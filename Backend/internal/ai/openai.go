package ai

import (
	"ai-clinic-system/internal/models"
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"os"
	"strings"
)

type OpenAIRequest struct {
	Model    string              `json:"model"`
	Messages []map[string]string `json:"messages"`
}

type OpenAIResponse struct {
	Choices []struct {
		Message struct {
			Content string `json:"content"`
		} `json:"message"`
	} `json:"choices"`
}

func ParseMedicalText(input string) (models.ParseResponse, error) {
	var pr models.ParseResponse

	apiKey := os.Getenv("OPENAI_API_KEY")
	if apiKey == "" {
		return pr, fmt.Errorf("missing OPENAI_API_KEY")
	}

	url := "https://api.openai.com/v1/chat/completions"

	prompt := fmt.Sprintf(`
You are a medical data extraction tool.
Extract structured medical data from the text.

RULES:
- "meaningful_data" MUST be false if the text lacks clinical value (e.g. "hi", "how are you", random noise).
- "notes" MUST include symptoms, diagnoses, or general patient condition.
- Extract drugs with specific strength (e.g. 500mg) separated from name.
- Dosage MUST be mass/amount (e.g. 500mg, 10ml).
- Extract lab tests as an array of strings.
- Return ONLY valid JSON.

FALLBACK:
If the input is non-medical, return:
{ "drugs": [], "lab_tests": [], "notes": "", "meaningful_data": false }

VALID FORMAT:
{
  "drugs": [{"name": "Paracetamol", "strength": "500mg", "dosage": "500mg", "frequency": "Daily", "duration_days": 5}],
  "lab_tests": ["ECG"],
  "notes": "Patient has fever...",
  "meaningful_data": true
}

Text: %s
`, input)

	reqBody := OpenAIRequest{
		Model: "gpt-4o-mini",
		Messages: []map[string]string{
			{"role": "system", "content": "You output only valid JSON. No text."},
			{"role": "user", "content": prompt},
		},
	}

	jsonData, err := json.Marshal(reqBody)
	if err != nil {
		return pr, err
	}

	req, err := http.NewRequest("POST", url, bytes.NewBuffer(jsonData))
	if err != nil {
		return pr, err
	}

	req.Header.Set("Authorization", "Bearer "+apiKey)
	req.Header.Set("Content-Type", "application/json")

	client := &http.Client{}
	resp, err := client.Do(req)
	if err != nil {
		return pr, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		return pr, fmt.Errorf("OpenAI API error: %s", string(body))
	}

	var aiResp OpenAIResponse
	if err := json.NewDecoder(resp.Body).Decode(&aiResp); err != nil {
		return pr, err
	}

	if len(aiResp.Choices) == 0 {
		return pr, fmt.Errorf("no response from AI")
	}

	content := cleanJSON(aiResp.Choices[0].Message.Content)

	var localRes struct {
		Drugs []struct {
			Name         string `json:"name"`
			Strength     string `json:"strength"`
			Dosage       string `json:"dosage"`
			Frequency    string `json:"frequency"`
			DurationDays int    `json:"duration_days"`
		} `json:"drugs"`
		LabTests       []string `json:"lab_tests"`
		Notes          string   `json:"notes"`
		MeaningfulData bool     `json:"meaningful_data"`
	}

	if err := json.Unmarshal([]byte(content), &localRes); err != nil {
		return pr, fmt.Errorf("failed to parse AI JSON: %v", err)
	}

	pr.Notes = localRes.Notes
	pr.MeaningfulData = localRes.MeaningfulData
	
	for _, d := range localRes.Drugs {
		pr.Drugs = append(pr.Drugs, models.StructuredDrug{
			Name:         d.Name,
			Strength:     d.Strength,
			Dosage:       d.Dosage,
			Frequency:    d.Frequency,
			DurationDays: d.DurationDays,
		})
	}
	for _, t := range localRes.LabTests {
		pr.LabTests = append(pr.LabTests, models.StructuredTest{
			Name: t,
		})
	}

	return pr, nil
}

func cleanJSON(input string) string {
	input = strings.TrimSpace(input)
	input = strings.TrimPrefix(input, "```json")
	input = strings.TrimPrefix(input, "```")
	input = strings.TrimSuffix(input, "```")
	return strings.TrimSpace(input)
}

type WhisperResponse struct {
	Text string `json:"text"`
}

func TranscribeAudio(audioFile io.Reader, fileName string) (string, error) {
	apiKey := os.Getenv("OPENAI_API_KEY")
	if apiKey == "" {
		return "", fmt.Errorf("missing OPENAI_API_KEY")
	}

	url := "https://api.openai.com/v1/audio/transcriptions"

	body := &bytes.Buffer{}
	writer := multipart.NewWriter(body)
	part, err := writer.CreateFormFile("file", fileName)
	if err != nil {
		return "", err
	}
	_, err = io.Copy(part, audioFile)
	if err != nil {
		return "", err
	}
	_ = writer.WriteField("model", "whisper-1")
	err = writer.Close()
	if err != nil {
		return "", err
	}

	req, err := http.NewRequest("POST", url, body)
	if err != nil {
		return "", err
	}
	req.Header.Set("Authorization", "Bearer "+apiKey)
	req.Header.Set("Content-Type", writer.FormDataContentType())

	client := &http.Client{}
	resp, err := client.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		respBody, _ := io.ReadAll(resp.Body)
		return "", fmt.Errorf("Whisper API error: %s", string(respBody))
	}

	var whisperResp WhisperResponse
	if err := json.NewDecoder(resp.Body).Decode(&whisperResp); err != nil {
		return "", err
	}

	return whisperResp.Text, nil
}

func GetClinicalSuggestions(currentData models.ParseResponse) (models.ClinicalSuggestions, error) {
	var suggestions models.ClinicalSuggestions
	apiKey := os.Getenv("OPENAI_API_KEY")
	if apiKey == "" {
		return suggestions, fmt.Errorf("missing OPENAI_API_KEY")
	}

	url := "https://api.openai.com/v1/chat/completions"

	prompt := fmt.Sprintf(`
You are a senior clinical consultant. 
Based on these current visit findings, suggest supplementary medications, lab tests, and advice.

CURRENT FINDINGS:
Notes: %s
Drugs: %+v
Lab Tests: %+v

RULES:
- Suggest ONLY 2-3 highly relevant items per category.
- Provide a clear "reason" for each suggestion.
- Advice should be patient-centric.
- Return ONLY valid JSON.

FORMAT:
{
  "suggested_drugs": [{"name": "Amoxicillin", "reason": "Potential bacterial secondary infection"}],
  "suggested_tests": [{"name": "Chest X-Ray", "reason": "Rule out pneumonia"}],
  "advice": ["Rest 3 days", "Increase fluid intake"]
}
`, currentData.Notes, currentData.Drugs, currentData.LabTests)

	reqBody := OpenAIRequest{
		Model: "gpt-4o-mini",
		Messages: []map[string]string{
			{"role": "system", "content": "You are a clinical assistant. Output JSON only."},
			{"role": "user", "content": prompt},
		},
	}

	jsonData, err := json.Marshal(reqBody)
	if err != nil {
		return suggestions, err
	}

	req, err := http.NewRequest("POST", url, bytes.NewBuffer(jsonData))
	if err != nil {
		return suggestions, err
	}

	req.Header.Set("Authorization", "Bearer "+apiKey)
	req.Header.Set("Content-Type", "application/json")

	client := &http.Client{}
	resp, err := client.Do(req)
	if err != nil {
		return suggestions, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		return suggestions, fmt.Errorf("OpenAI suggested API error: %s", string(body))
	}

	var aiResp OpenAIResponse
	if err := json.NewDecoder(resp.Body).Decode(&aiResp); err != nil {
		return suggestions, err
	}

	if len(aiResp.Choices) == 0 {
		return suggestions, fmt.Errorf("no response from AI")
	}

	content := cleanJSON(aiResp.Choices[0].Message.Content)
	if err := json.Unmarshal([]byte(content), &suggestions); err != nil {
		return suggestions, fmt.Errorf("failed to parse suggestion JSON: %v", err)
	}

	return suggestions, nil
}