import { useEffect, useState } from "react";
import { API_BASE } from "@/lib/api-base";
import { getToken } from "@/lib/session";

/** Calls onUpdate for each event the bot broadcasts. Returns whether the connection is up. */
export function useLiveUpdates(onUpdate: (type: string) => void) {
  const [live, setLive] = useState(false);

  useEffect(() => {
    let socket: WebSocket;
    let retry: ReturnType<typeof setTimeout>;
    let ping: ReturnType<typeof setInterval>;
    let stopped = false;

    function connect() {
      const token = getToken();
      if (!token) return;
      socket = new WebSocket(`${API_BASE.replace(/^http/, "ws")}/ws?token=${token}`);
      socket.onopen = () => {
        setLive(true);
        // Render closes a quiet connection, so say something every 30 seconds.
        ping = setInterval(() => socket.send('{"type":"ping"}'), 30_000);
      };
      socket.onmessage = (event) => {
        try {
          onUpdate(JSON.parse(event.data).type);
        } catch {
          // Not a message for the dashboard.
        }
      };
      socket.onclose = () => {
        setLive(false);
        clearInterval(ping);
        if (!stopped) retry = setTimeout(connect, 3_000);
      };
    }

    connect();
    return () => {
      stopped = true;
      clearTimeout(retry);
      clearInterval(ping);
      socket?.close();
    };
  }, [onUpdate]);

  return live;
}
