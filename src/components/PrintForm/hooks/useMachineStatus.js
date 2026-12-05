// hooks/useMachineStatus.js
// Exchanges the QR code (?q=CODE) for an upload session, cleans the URL,
// keeps the session token for this tab and polls the machine's status.
import { useEffect, useState } from "react";
import * as machineApi from "../../../api/machine.api";
import { MACHINE_STATUS_POLL_MS } from "../../../config";

const TOKEN_KEY = "uploadToken";
// Read once at import time so React StrictMode's double effect can't lose it
const INITIAL_Q = new URLSearchParams(window.location.search).get("q");

export function useMachineStatus() {
  const [uploadToken, setUploadToken] = useState(() => {
    try { return sessionStorage.getItem(TOKEN_KEY); } catch { return null; }
  });
  const [machineStatus, setMachineStatus] = useState(null);
  const [error, setError] = useState(null);

  // 1) Exchange ?q=CODE for a session token, then clean the address bar
  useEffect(() => {
    if (!INITIAL_Q) {
      if (!sessionStorage.getItem(TOKEN_KEY)) setError("Please scan the QR code on the printer to start.");
      return;
    }
    (async () => {
      try {
        const data = await machineApi.resolveQr(INITIAL_Q);
        sessionStorage.setItem(TOKEN_KEY, data.uploadToken);
        setUploadToken(data.uploadToken);
        setMachineStatus(data);
        setError(null);
      } catch (e) {
        setError(e.message || "Could not read this QR code. Please scan again.");
      } finally {
        window.history.replaceState({}, "", window.location.pathname);
      }
    })();
  }, []);

  // 2) Poll status with the token
  useEffect(() => {
    if (!uploadToken) return;
    let stop = false;
    const poll = async () => {
      try {
        const data = await machineApi.getSessionStatus(uploadToken);
        if (stop) return;
        setMachineStatus(data);
        setError(null);
      } catch (e) {
        if (stop) return;
        if (e.status === 403) {
          sessionStorage.removeItem(TOKEN_KEY);
          setUploadToken(null);
          setError(e.message);
        }
      }
    };
    poll();
    const id = setInterval(poll, MACHINE_STATUS_POLL_MS || 30000);
    return () => { stop = true; clearInterval(id); };
  }, [uploadToken]);

  const isLocked = !!machineStatus?.is_print_locked;

  return {
    uploadToken,
    machineStatus,
    error,
    isLocked,
    isOnline: !!machineStatus?.is_online && !isLocked,
  };
}



// // hooks/useMachineStatus.js
// // Reads the machine ID from the QR link (?machine=MH100 or ?mh=MH100),
// // remembers it for this tab, and polls the machine's status.
// import { useState, useEffect, useCallback } from "react";
// import { getMachineStatus } from "../../../api/machine.api";
// import { MACHINE_STATUS_POLL_MS } from "../../../config";

// const MACHINE_STORAGE_KEY = "kiosk_machine_id";

// function readMachineIdFromUrl() {
//   const params = new URLSearchParams(window.location.search);
//   return params.get("machine") || params.get("mh") || "";
// }

// function resolveMachineId() {
//   const fromUrl = readMachineIdFromUrl();
//   if (fromUrl) {
//     // QR scanned — remember it and clean the URL
//     try { sessionStorage.setItem(MACHINE_STORAGE_KEY, fromUrl); } catch { /* ignore */ }
//     window.history.replaceState({}, "", window.location.pathname);
//     return fromUrl;
//   }
//   // No QR param — page reload in the same tab
//   try { return sessionStorage.getItem(MACHINE_STORAGE_KEY) || ""; } catch { return ""; }
// }

// export function useMachineStatus() {
//   const [machineId] = useState(resolveMachineId);
//   const [machineStatus, setMachineStatus] = useState(null);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState(machineId ? "" : "Invalid kiosk link. Machine not specified.");

//   const fetchStatus = useCallback(async () => {
//     if (!machineId) return;
//     try {
//       setLoading(true);
//       const data = await getMachineStatus(machineId);
//       setMachineStatus(data);
//       setError("");
//     } catch (err) {
//       setError(err.status === 404 ? "This machine was not found." : err.message || "Could not fetch machine status.");
//     } finally {
//       setLoading(false);
//     }
//   }, [machineId]);

//   useEffect(() => {
//     if (!machineId) return;
//     fetchStatus();
//     const interval = setInterval(fetchStatus, MACHINE_STATUS_POLL_MS);
//     return () => clearInterval(interval);
//   }, [machineId, fetchStatus]);

//   const isLocked = machineStatus?.is_print_locked ? true : false;

//   return {
//     machineId,
//     machineStatus,
//     loading,
//     error,
//     isLocked,
//     // Online = Pi sent a heartbeat in the last 2 minutes AND has paper
//     isOnline: !!machineStatus?.is_online && !isLocked,
//     refreshStatus: fetchStatus,
//   };
// }
