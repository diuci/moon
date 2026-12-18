export const PROGRESS_KEY: string
export const ARCHIVE_KEY: string
export const LEARN_COOKIE: string
export interface ProgressItem { type: string; id: string; title: string; url: string; sub?: string }
export interface ProgressState { v: 1; site: string; updatedAt: number; favorites: Record<string, any>; reviews: Record<string, any>; recent: any[]; games: Record<string, any>; daily: Record<string, any>; settings: Record<string, any> }
export function emptyProgress(site?: string): ProgressState
export function loadProgress(site?: string, now?: number): ProgressState
export function saveProgress(site: string, state: ProgressState): ProgressState
export function readLearnCookie(): any
export function writeLearnCookie(data: any): void
export function recordRecent(site: string, item: ProgressItem): ProgressState
export function isFavorite(site: string, type: string, id: string): boolean
export function toggleFavorite(site: string, item: ProgressItem, force?: boolean): { added: boolean; state: ProgressState }
export function toggleReview(site: string, item: ProgressItem, force?: boolean): { enabled: boolean; state: ProgressState }
export function recordReview(site: string, item: ProgressItem, remembered?: boolean, now?: number): ProgressState
export function dueReviews(site: string, now?: number): any[]
export function allReviews(site: string): any[]
export function setGameRecord(site: string, gameId: string, patch?: Record<string, any>): ProgressState
export function getGameRecord(site: string, gameId: string): any
export function touchDaily(site: string, activity?: string, now?: number): ProgressState
export function encodeExport(site: string, state?: ProgressState): string
export function encodeExport2(site: string, state?: ProgressState, extra?: Record<string, any>): string
export function decodeExport(code: string): { v?: number; site: string; data: ProgressState; extra?: Record<string, any>; exportedAt: string; archive?: any } | null
export function emptyArchive(): any
export function loadArchive(): any
export function saveArchive(archive: any): any
export function mergeArchive(archive: any, decoded: any): any
export function clearProgress(site: string): ProgressState
export function bindFavoriteButtons(root?: Document | Element, site?: string): () => void
export function bindLearning(root?: Document | Element, site?: string, options?: { recordVisit?: boolean }): () => void
