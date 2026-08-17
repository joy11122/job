"use client";

import { useCallback, useState } from "react";

export type GeoStatus = "idle" | "locating" | "success" | "denied" | "unavailable" | "unsupported" | "insecure";

export interface GeoState {
  status: GeoStatus;
  lat: number | null;
  lng: number | null;
  accuracy: number | null;
  error: string | null;
}

export function useGeolocation() {
  const [state, setState] = useState<GeoState>({
    status: "idle",
    lat: null,
    lng: null,
    accuracy: null,
    error: null,
  });

  const request = useCallback(() => {
    // Browsers only expose navigator.geolocation on "secure contexts":
    // https, or http on localhost/127.0.0.1. Opening the dev server from a
    // phone via a LAN IP (http://192.168.x.x:3000) is neither, so the API
    // is silently absent there even though it works fine on desktop
    // localhost. Detect that case specifically so the message actually
    // tells people how to fix it, instead of implying the browser itself
    // is the problem.
    if (typeof window !== "undefined" && !window.isSecureContext) {
      setState((s) => ({
        ...s,
        status: "insecure",
        error:
          "Location requires a secure connection. Run the dev server with `npm run dev:mobile` (HTTPS) and open that address on your phone, or use it over a deployed HTTPS site.",
      }));
      return;
    }
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setState((s) => ({ ...s, status: "unsupported", error: "This browser doesn't support location." }));
      return;
    }
    setState((s) => ({ ...s, status: "locating", error: null }));
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setState({
          status: "success",
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          error: null,
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setState((s) => ({
            ...s,
            status: "denied",
            error: "Location access was denied.",
          }));
        } else if (err.code === err.TIMEOUT) {
          setState((s) => ({
            ...s,
            status: "unavailable",
            error: "Getting your location took too long. Try again.",
          }));
        } else {
          setState((s) => ({
            ...s,
            status: "unavailable",
            error: "Your location isn't available right now.",
          }));
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000,
      }
    );
  }, []);

  const setManualLocation = useCallback((lat: number, lng: number) => {
    setState({ status: "success", lat, lng, accuracy: null, error: null });
  }, []);

  return { ...state, request, setManualLocation };
}
