package models

type Note struct {
	ID       int    `json:"id"`
	VisitID  int    `json:"visit_id"`
	NoteText string `json:"note_text"`
}
