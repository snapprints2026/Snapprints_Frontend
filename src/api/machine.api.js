// src/api/machine.api.js — public kiosk info
import { apiRequest } from "./client";

/** QR code → { uploadToken, is_online, paper_level, is_print_locked } */
export const resolveQr = (code) =>
  apiRequest(`/machines/qr/${encodeURIComponent(code)}`, { auth: false });

/** → { is_online, paper_level, is_print_locked } */
export const getSessionStatus = (uploadToken) =>
  apiRequest(`/machines/session-status`, {
    method: "POST",
    auth: false,
    body: { uploadToken },
  });