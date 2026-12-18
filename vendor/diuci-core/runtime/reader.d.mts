export const READER_KEY: string
export const READER_SIZES: string[]
export const READER_LINES: string[]
export const READER_BAR_HTML: string
export const READER_BOOTSTRAP: string
export interface ReaderSettings { size: 'std' | 'lg' | 'xl'; line: 'normal' | 'loose' }
export function readReaderSettings(): ReaderSettings
export function saveReaderSettings(settings: Partial<ReaderSettings>): ReaderSettings
export function applyReader(root: Element, settings?: ReaderSettings): void
export function mountReader(bar?: Element | null, roots?: NodeListOf<Element> | string): { paint: () => void, readonly settings: ReaderSettings } | null