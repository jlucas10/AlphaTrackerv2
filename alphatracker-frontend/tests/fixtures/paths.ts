import { fileURLToPath } from 'node:url';

// Shared constants, kept out of playwright.config.ts so tests never import the config itself.
export const FRONTEND_URL = 'http://localhost:5173';
export const API_URL = process.env.API_URL ?? 'http://localhost:8080/api/v1';
export const AUTH_FILE = fileURLToPath(new URL('../.auth/user.json', import.meta.url));
export const TOPSTEPX_CSV = fileURLToPath(new URL('./data/topstepx_trades.csv', import.meta.url));
