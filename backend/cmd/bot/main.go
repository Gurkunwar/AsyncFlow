package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/Gurkunwar/asyncflow/internal/api"
	"github.com/Gurkunwar/asyncflow/internal/bot"
	"github.com/Gurkunwar/asyncflow/internal/bot/standup"
	"github.com/Gurkunwar/asyncflow/internal/database"
	"github.com/Gurkunwar/asyncflow/internal/services"
	"github.com/Gurkunwar/asyncflow/internal/store"
	"github.com/joho/godotenv"
)

func main() {
	_ = godotenv.Load()

	db, err := database.InitDB()
	if err != nil {
		log.Fatalf("❌ Failed to connect to Database: %v", err)
	}

	rdb, err := store.InitRedis()
	if err != nil {
		log.Fatalf("❌ Failed to connect to Redis: %v", err)
	}

	dg, err := bot.NewSession()
	if err != nil {
		log.Fatalf("❌ Failed to create Discord session: %v", err)
	}

	standupSvc := &services.StandupService{
		DB:      db,
		Session: dg,
	}
	userSvc := &services.UserService{DB: db}
	pollSvc := services.NewPollService(db, dg)

	apiServer := api.NewServer(db, dg, standupSvc, pollSvc)
	handler := bot.NewBotHandler(dg, rdb, db, standupSvc, pollSvc, userSvc)

	standupSvc.TriggerFunc = handler.Standups.InitiateStandup

	dg.AddHandler(handler.OnInteraction)
	dg.AddHandler(handler.Polls.OnVoteAdd)
	dg.AddHandler(handler.Polls.OnVoteRemove)
	dg.AddHandler(handler.HandleGuildCreate)
	dg.AddHandler(handler.OnReady)

	standupSvc.StartTimezoneWorker()
	standup.InitCronScheduler(standupSvc)

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	server := &http.Server{
		Addr:              ":" + port,
		Handler:           apiServer.Routes(),
		ReadHeaderTimeout: 10 * time.Second,
	}
	go func() {
		log.Printf("🌐 API Server running on http://localhost:%s", port)
		if err := server.ListenAndServe(); !errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("HTTP server crashed: %v", err)
		}
	}()

	if err := dg.Open(); err != nil {
		log.Fatal(err)
	}

	if os.Getenv("REGISTER_COMMANDS") == "true" {
		bot.RegisterCommands(dg)
	} else {
		log.Println("⏭️ Skipping command registration to avoid Cloudflare blocks.")
	}

	log.Println("AsyncFlow is live!")
	stop := make(chan os.Signal, 1)
	signal.Notify(stop, syscall.SIGINT, syscall.SIGTERM, os.Interrupt)
	<-stop

	log.Println("Shutting down...")
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := server.Shutdown(ctx); err != nil {
		log.Printf("HTTP shutdown: %v", err)
	}
	if err := dg.Close(); err != nil {
		log.Printf("Discord shutdown: %v", err)
	}
}
