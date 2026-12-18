package dimsum_test

import (
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"testing"

	"wb-dimsum-api/internal/dimsum"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
)

func setupTestApp(t *testing.T) *fiber.App {
	t.Helper()

	repo, err := dimsum.NewEmbeddedRepository()
	if err != nil {
		t.Fatalf("failed to create embedded repository: %v", err)
	}

	app := fiber.New()
	app.Use(cors.New(cors.Config{
		AllowOrigins: "*",
		AllowMethods: "GET,HEAD,OPTIONS",
		AllowHeaders: "Origin, Content-Type, Accept",
	}))
	app.Get("/health", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{"status": "ok"})
	})

	handler := dimsum.NewHandler(repo)
	handler.RegisterRoutes(app.Group("/api/v1"))

	return app
}

func doRequest(t *testing.T, app *fiber.App, method, target string, headers map[string]string) (*http.Response, []byte) {
	t.Helper()
	req := httptest.NewRequest(method, target, nil)
	for k, v := range headers {
		req.Header.Set(k, v)
	}
	resp, err := app.Test(req, -1)
	if err != nil {
		t.Fatalf("app.Test(%s %s) failed: %v", method, target, err)
	}
	defer resp.Body.Close()
	body, err := io.ReadAll(resp.Body)
	if err != nil {
		t.Fatalf("read response body: %v", err)
	}
	return resp, body
}

func TestHealthEndpoint(t *testing.T) {
	app := setupTestApp(t)
	resp, body := doRequest(t, app, http.MethodGet, "/health", nil)

	if resp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200, got %d", resp.StatusCode)
	}
	var payload map[string]string
	if err := json.Unmarshal(body, &payload); err != nil {
		t.Fatalf("invalid json: %v", err)
	}
	if payload["status"] != "ok" {
		t.Fatalf("expected status=ok, got %q", payload["status"])
	}
}

func TestGetAllDimsum(t *testing.T) {
	app := setupTestApp(t)
	resp, body := doRequest(t, app, http.MethodGet, "/api/v1/dimsum", map[string]string{
		"Origin": "http://localhost:8081",
	})

	if resp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200, got %d", resp.StatusCode)
	}
	if got := resp.Header.Get("Access-Control-Allow-Origin"); got != "*" {
		t.Fatalf("expected Access-Control-Allow-Origin=*, got %q", got)
	}

	var payload struct {
		Success bool            `json:"success"`
		Total   int             `json:"total"`
		Data    []dimsum.Dimsum `json:"data"`
	}
	if err := json.Unmarshal(body, &payload); err != nil {
		t.Fatalf("invalid json: %v", err)
	}
	if !payload.Success || payload.Total != 5 || len(payload.Data) != 5 {
		t.Fatalf("expected 5 items, got success=%v total=%d len=%d", payload.Success, payload.Total, len(payload.Data))
	}
}

func TestFilterDimsumByCategoryAndQuery(t *testing.T) {
	app := setupTestApp(t)

	// Filter kategori kukus
	resp, body := doRequest(t, app, http.MethodGet, "/api/v1/dimsum?category=kukus", nil)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200, got %d", resp.StatusCode)
	}
	var catPayload struct {
		Success bool            `json:"success"`
		Total   int             `json:"total"`
		Data    []dimsum.Dimsum `json:"data"`
	}
	if err := json.Unmarshal(body, &catPayload); err != nil {
		t.Fatalf("invalid json: %v", err)
	}
	if catPayload.Total != 2 {
		t.Fatalf("expected 2 kukus items, got %d", catPayload.Total)
	}

	// Query search: "kucai" hanya ada di lumpia
	resp, body = doRequest(t, app, http.MethodGet, "/api/v1/dimsum?q=kucai", nil)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200, got %d", resp.StatusCode)
	}
	var qPayload struct {
		Total int             `json:"total"`
		Data  []dimsum.Dimsum `json:"data"`
	}
	if err := json.Unmarshal(body, &qPayload); err != nil {
		t.Fatalf("invalid json: %v", err)
	}
	if qPayload.Total != 1 || qPayload.Data[0].ID != "lumpia" {
		t.Fatalf("expected 1 item (lumpia), got total=%d data=%+v", qPayload.Total, qPayload.Data)
	}

	// Query search: "puyuh" ada di ekado dan paket
	resp, body = doRequest(t, app, http.MethodGet, "/api/v1/dimsum?q=puyuh", nil)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200, got %d", resp.StatusCode)
	}
	if err := json.Unmarshal(body, &qPayload); err != nil {
		t.Fatalf("invalid json: %v", err)
	}
	if qPayload.Total != 2 {
		t.Fatalf("expected 2 items (ekado & paket), got total=%d", qPayload.Total)
	}

	// Kategori tidak ada harus tetap mengembalikan [] bukan null
	resp, body = doRequest(t, app, http.MethodGet, "/api/v1/dimsum?category=minuman", nil)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200, got %d", resp.StatusCode)
	}
	var emptyPayload struct {
		Total int             `json:"total"`
		Data  json.RawMessage `json:"data"`
	}
	if err := json.Unmarshal(body, &emptyPayload); err != nil {
		t.Fatalf("invalid json: %v", err)
	}
	if emptyPayload.Total != 0 || string(emptyPayload.Data) != "[]" {
		t.Fatalf("expected total=0 and data=[], got total=%d data=%s", emptyPayload.Total, string(emptyPayload.Data))
	}
}

func TestGetDimsumCategories(t *testing.T) {
	app := setupTestApp(t)
	resp, body := doRequest(t, app, http.MethodGet, "/api/v1/dimsum/categories", nil)

	if resp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200, got %d", resp.StatusCode)
	}
	var payload struct {
		Success bool                     `json:"success"`
		Total   int                      `json:"total"`
		Data    []dimsum.CategorySummary `json:"data"`
	}
	if err := json.Unmarshal(body, &payload); err != nil {
		t.Fatalf("invalid json: %v", err)
	}
	if !payload.Success || payload.Total != 3 {
		t.Fatalf("expected 3 categories, got success=%v total=%d", payload.Success, payload.Total)
	}
}

func TestGetDimsumByID(t *testing.T) {
	app := setupTestApp(t)

	resp, body := doRequest(t, app, http.MethodGet, "/api/v1/dimsum/siomay", nil)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200, got %d", resp.StatusCode)
	}
	var okPayload struct {
		Success bool          `json:"success"`
		Data    dimsum.Dimsum `json:"data"`
	}
	if err := json.Unmarshal(body, &okPayload); err != nil {
		t.Fatalf("invalid json: %v", err)
	}
	if !okPayload.Success || okPayload.Data.ID != "siomay" || okPayload.Data.Price != 24000 {
		t.Fatalf("unexpected payload: %+v", okPayload)
	}

	resp, _ = doRequest(t, app, http.MethodGet, "/api/v1/dimsum/tidak-ada", nil)
	if resp.StatusCode != http.StatusNotFound {
		t.Fatalf("expected 404, got %d", resp.StatusCode)
	}
}

func TestReadOnlyRejectsWriteMethods(t *testing.T) {
	app := setupTestApp(t)

	for _, method := range []string{http.MethodPost, http.MethodPut, http.MethodDelete} {
		resp, _ := doRequest(t, app, method, "/api/v1/dimsum", nil)
		if resp.StatusCode != http.StatusMethodNotAllowed {
			t.Fatalf("expected 405 for %s, got %d", method, resp.StatusCode)
		}
	}
}
