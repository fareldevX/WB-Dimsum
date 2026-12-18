package main

import (
	"log"
	"os"
	"os/signal"
	"syscall"
	"time"

	"wb-dimsum-api/internal/server"
)

func main() {
	port := server.GetEnv("PORT", "8080")
	corsOrigins := server.GetEnv("CORS_ALLOW_ORIGINS", "*")
	dataPath := os.Getenv("DIMSUM_DATA_PATH")
	appEnv := server.GetEnv("APP_ENV", "production")

	repo, err := server.LoadRepository(dataPath)
	if err != nil {
		log.Fatalf("gagal memuat data dimsum: %v", err)
	}

	app := server.New(repo, server.Config{
		CORSAllowOrigins:      corsOrigins,
		DisableStartupMessage: appEnv == "production",
		EnableLogger:          true,
	})

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, os.Interrupt, syscall.SIGTERM)

	go func() {
		<-quit
		log.Println("mematikan server...")
		if err := app.ShutdownWithTimeout(5 * time.Second); err != nil {
			log.Printf("error saat shutdown: %v", err)
		}
	}()

	log.Printf("WB Dimsum API (%s) berjalan pada port %s", appEnv, port)
	if err := app.Listen(":" + port); err != nil {
		log.Fatalf("server berhenti: %v", err)
	}
}
