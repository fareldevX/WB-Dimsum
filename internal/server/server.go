package server

import (
	"os"

	"wb-dimsum-api/internal/dimsum"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/logger"
	"github.com/gofiber/fiber/v2/middleware/recover"
)

// Config mengatur parameter pembuatan server Fiber.
type Config struct {
	CORSAllowOrigins      string
	DisableStartupMessage bool
	EnableLogger          bool
}

// New membangun instance Fiber lengkap dengan middleware dan route read-only dimsum.
func New(repo dimsum.Repository, cfg Config) *fiber.App {
	app := fiber.New(fiber.Config{
		AppName:               "WB Dimsum API v1",
		DisableStartupMessage: cfg.DisableStartupMessage,
	})

	app.Use(recover.New())
	if cfg.EnableLogger {
		app.Use(logger.New())
	}

	allowOrigins := cfg.CORSAllowOrigins
	if allowOrigins == "" {
		allowOrigins = "*"
	}

	app.Use(cors.New(cors.Config{
		AllowOrigins: allowOrigins,
		AllowMethods: "GET,HEAD,OPTIONS",
		AllowHeaders: "Origin, Content-Type, Accept",
	}))

	healthHandler := func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{"status": "ok"})
	}
	app.Get("/health", healthHandler)
	app.Get("/api/health", healthHandler)

	handler := dimsum.NewHandler(repo)
	handler.RegisterRoutes(app.Group("/api/v1"))

	return app
}

// LoadRepository memuat data dimsum dari DIMSUM_DATA_PATH atau embedded JSON bawaan.
func LoadRepository(dataPath string) (dimsum.Repository, error) {
	if dataPath != "" {
		return dimsum.NewFileRepository(dataPath)
	}
	return dimsum.NewEmbeddedRepository()
}

// GetEnv membaca environment variable dengan nilai fallback default.
func GetEnv(key, fallback string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return fallback
}
