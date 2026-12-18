package dimsum

import (
	_ "embed"
	"encoding/json"
	"fmt"
	"os"
	"strings"
)

//go:embed dimsum.json
var embeddedData []byte

// Repository menyediakan akses baca-saja ke data menu dimsum.
type Repository interface {
	FindAll(filter Filter) []Dimsum
	FindByID(id string) (Dimsum, bool)
	GetCategories() []CategorySummary
}

type memoryRepository struct {
	items []Dimsum
	byID  map[string]Dimsum
}

// NewEmbeddedRepository membuat repository dari data JSON bawaan yang di-embed.
func NewEmbeddedRepository() (Repository, error) {
	return newRepositoryFromBytes(embeddedData)
}

// NewFileRepository memuat data dimsum dari file JSON eksternal.
func NewFileRepository(path string) (Repository, error) {
	raw, err := os.ReadFile(path)
	if err != nil {
		return nil, fmt.Errorf("read dimsum data %q: %w", path, err)
	}
	return newRepositoryFromBytes(raw)
}

func newRepositoryFromBytes(raw []byte) (Repository, error) {
	var items []Dimsum
	if err := json.Unmarshal(raw, &items); err != nil {
		return nil, fmt.Errorf("parse dimsum json: %w", err)
	}

	byID := make(map[string]Dimsum, len(items))
	for _, item := range items {
		byID[strings.ToLower(item.ID)] = item
	}

	return &memoryRepository{
		items: items,
		byID:  byID,
	}, nil
}

func (r *memoryRepository) FindAll(filter Filter) []Dimsum {
	cat := strings.TrimSpace(strings.ToLower(filter.Category))
	q := strings.TrimSpace(strings.ToLower(filter.Query))

	results := make([]Dimsum, 0, len(r.items))
	for _, item := range r.items {
		if cat != "" && cat != "all" && strings.ToLower(item.Category) != cat {
			continue
		}
		if q != "" && !matchesQuery(item, q) {
			continue
		}
		results = append(results, item)
	}
	return results
}

func (r *memoryRepository) FindByID(id string) (Dimsum, bool) {
	item, ok := r.byID[strings.TrimSpace(strings.ToLower(id))]
	return item, ok
}

func (r *memoryRepository) GetCategories() []CategorySummary {
	order := make([]string, 0)
	grouped := make(map[string]*CategorySummary)

	for _, item := range r.items {
		key := strings.ToLower(item.Category)
		summary, exists := grouped[key]
		if !exists {
			label := item.CategoryLabel
			if label == "" {
				label = item.Category
			}
			summary = &CategorySummary{
				ID:    key,
				Label: label,
			}
			grouped[key] = summary
			order = append(order, key)
		}
		summary.Count++
	}

	out := make([]CategorySummary, 0, len(order))
	for _, key := range order {
		out = append(out, *grouped[key])
	}
	return out
}

func matchesQuery(item Dimsum, q string) bool {
	return strings.Contains(strings.ToLower(item.Name), q) ||
		strings.Contains(strings.ToLower(item.Description), q) ||
		strings.Contains(strings.ToLower(item.Detail), q)
}
