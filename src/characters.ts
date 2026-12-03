import type { CharacterId } from "./types";

export type CharacterDef = {
  id: CharacterId;
  name: string;
  role: string;
  color: string;
  /** warna lebih gelap untuk bayangan/aksesori */
  shade: string;
  /** posisi titik tengah tepi meja (koordinat adegan 1080x1920) */
  x: number;
  y: number;
  scale: number;
  /** urutan gambar: baris belakang dulu */
  row: number;
  /** offset frame acak supaya napas/kedip tidak serempak */
  seed: number;
  /** sisi layar hologram: -1 kiri, 1 kanan */
  holoSide: -1 | 1;
  deskWidth: number;
};

export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  yusril: { id: "yusril", name: "Yusril", role: "CEO", color: "#4f8cff", shade: "#1f3f8f", x: 540, y: 1000, scale: 0.74, row: 0, seed: 3, holoSide: 1, deskWidth: 400 },
  luna: { id: "luna", name: "Luna", role: "Lead Designer", color: "#b57bff", shade: "#5b2fa0", x: 235, y: 1225, scale: 0.84, row: 1, seed: 11, holoSide: 1, deskWidth: 340 },
  bimo: { id: "bimo", name: "Bimo", role: "Marketing", color: "#ff8a3d", shade: "#a8431a", x: 845, y: 1225, scale: 0.84, row: 1, seed: 23, holoSide: 1, deskWidth: 340 },
  sage: { id: "sage", name: "Sage", role: "Data Analyst", color: "#aab6cc", shade: "#4c5770", x: 225, y: 1690, scale: 0.94, row: 2, seed: 37, holoSide: 1, deskWidth: 330 },
  mira: { id: "mira", name: "Mira", role: "Customer Service", color: "#2fd4b5", shade: "#0e7a68", x: 855, y: 1690, scale: 0.94, row: 2, seed: 41, holoSide: 1, deskWidth: 330 },
  magang: { id: "magang", name: "Si Magang", role: "Magang", color: "#ffd23f", shade: "#a8820a", x: 540, y: 1715, scale: 0.9, row: 3, seed: 53, holoSide: 1, deskWidth: 220 },
};

/** Posisi lokal (sebelum skala) tubuh Si Magang saat terkapar di depan mejanya. */
export const FALL_SPOT = { x: -40, y: 200 };

export const DRAW_ORDER: CharacterId[] = ["yusril", "luna", "bimo", "sage", "mira", "magang"];
