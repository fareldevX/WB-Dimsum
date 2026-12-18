package dimsum

import "github.com/gofiber/fiber/v2"

// Handler menangani endpoint read-only untuk mengambil data dimsum.
type Handler struct {
	repo Repository
}

// NewHandler membuat instance Handler baru dengan repository yang diberikan.
func NewHandler(repo Repository) *Handler {
	return &Handler{repo: repo}
}

// RegisterRoutes mendaftarkan seluruh route GET dimsum pada router Fiber.
func (h *Handler) RegisterRoutes(router fiber.Router) {
	group := router.Group("/dimsum")
	group.Get("/", h.GetAll)
	group.Get("/categories", h.GetCategories)
	group.Get("/:id", h.GetByID)
}

// GetAll mengembalikan daftar dimsum dengan dukungan query filter ?category= dan ?q=.
func (h *Handler) GetAll(c *fiber.Ctx) error {
	filter := Filter{
		Category: c.Query("category"),
		Query:    c.Query("q"),
	}
	items := h.repo.FindAll(filter)

	return c.JSON(fiber.Map{
		"success": true,
		"total":   len(items),
		"data":    items,
	})
}

// GetCategories mengembalikan daftar kategori dimsum yang tersedia beserta jumlah itemnya.
func (h *Handler) GetCategories(c *fiber.Ctx) error {
	categories := h.repo.GetCategories()

	return c.JSON(fiber.Map{
		"success": true,
		"total":   len(categories),
		"data":    categories,
	})
}

// GetByID mengembalikan satu data dimsum berdasarkan ID.
func (h *Handler) GetByID(c *fiber.Ctx) error {
	id := c.Params("id")
	item, ok := h.repo.FindByID(id)
	if !ok {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"success": false,
			"error":   "menu dimsum tidak ditemukan",
		})
	}

	return c.JSON(fiber.Map{
		"success": true,
		"data":    item,
	})
}
