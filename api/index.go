package handler

import (
	"net/http"
	"os"

	"wb-dimsum-api/internal/server"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/adaptor"
)

var (
	fiberApp *fiber.App
	initErr  error
)

func init() {
	repo, err := server.LoadRepository(os.Getenv("DIMSUM_DATA_PATH"))
	if err != nil {
		initErr = err
		return
	}

	fiberApp = server.New(repo, server.Config{
		CORSAllowOrigins:      server.GetEnv("CORS_ALLOW_ORIGINS", "*"),
		DisableStartupMessage: true,
		EnableLogger:          false,
	})
}

// Handler adalah entrypoint Vercel Go Serverless Function untuk API WB Dimsum.
func Handler(w http.ResponseWriter, r *http.Request) {
	if initErr != nil {
		http.Error(w, "failed to initialize dimsum API", http.StatusInternalServerError)
		return
	}

	r.RequestURI = r.URL.String()
	adaptor.FiberApp(fiberApp)(w, r)
}
