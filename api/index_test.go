package handler

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestVercelHandlerEndpoints(t *testing.T) {
	tests := []struct {
		name       string
		method     string
		target     string
		wantStatus int
	}{
		{name: "health", method: http.MethodGet, target: "/api/health", wantStatus: http.StatusOK},
		{name: "all dimsum", method: http.MethodGet, target: "/api/v1/dimsum", wantStatus: http.StatusOK},
		{name: "filter category and query", method: http.MethodGet, target: "/api/v1/dimsum?category=kukus&q=siomay", wantStatus: http.StatusOK},
		{name: "by id", method: http.MethodGet, target: "/api/v1/dimsum/siomay", wantStatus: http.StatusOK},
		{name: "categories", method: http.MethodGet, target: "/api/v1/dimsum/categories", wantStatus: http.StatusOK},
		{name: "reject post", method: http.MethodPost, target: "/api/v1/dimsum", wantStatus: http.StatusMethodNotAllowed},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			req := httptest.NewRequest(tc.method, tc.target, nil)
			rec := httptest.NewRecorder()
			Handler(rec, req)

			if rec.Code != tc.wantStatus {
				t.Fatalf("%s %s: expected status %d, got %d (body=%s)", tc.method, tc.target, tc.wantStatus, rec.Code, rec.Body.String())
			}
		})
	}

	// Pastikan query parameter ter-parse dengan benar melalui adaptor.FiberApp
	req := httptest.NewRequest(http.MethodGet, "/api/v1/dimsum?category=kukus&q=siomay", nil)
	rec := httptest.NewRecorder()
	Handler(rec, req)

	var payload struct {
		Success bool `json:"success"`
		Total   int  `json:"total"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &payload); err != nil {
		t.Fatalf("invalid json response: %v", err)
	}
	if !payload.Success || payload.Total != 1 {
		t.Fatalf("expected success=true total=1, got %+v", payload)
	}
}
