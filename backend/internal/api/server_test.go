package api

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

type noNetwork struct{ t *testing.T }

func (n noNetwork) RoundTrip(*http.Request) (*http.Response, error) {
	n.t.Error("the handler called Discord")
	return nil, http.ErrHandlerTimeout
}

func TestLoginWithoutACodeStopsBeforeCallingDiscord(t *testing.T) {
	original := http.DefaultClient.Transport
	http.DefaultClient.Transport = noNetwork{t}
	t.Cleanup(func() { http.DefaultClient.Transport = original })

	w := httptest.NewRecorder()
	HandleDiscordLogin(nil)(w, httptest.NewRequest("GET", "/api/auth/discord", nil))
	if w.Code != http.StatusBadRequest {
		t.Errorf("status = %d, want 400", w.Code)
	}
}

func TestBrowsersCanReadEveryResponse(t *testing.T) {
	h := (&Server{}).Routes()
	send := func(method string) *httptest.ResponseRecorder {
		r := httptest.NewRequest(method, "/api/dashboard/stats", nil)
		r.Header.Set("CF-Connecting-IP", "198.51.100.77")
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		return w
	}

	for range 50 {
		if w := send("OPTIONS"); w.Code >= 400 {
			t.Fatalf("preflight got %d; it must not count against the rate limit", w.Code)
		}
	}

	var limited *httptest.ResponseRecorder
	for range 50 {
		limited = send("GET")
	}
	if limited.Code != http.StatusTooManyRequests {
		t.Fatalf("status = %d, want 429", limited.Code)
	}
	if limited.Header().Get("Access-Control-Allow-Origin") == "" {
		t.Error("429 has no CORS header, so the dashboard sees a network error instead")
	}
}
