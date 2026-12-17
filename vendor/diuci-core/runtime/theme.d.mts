export declare const THEME_KEY: string
export declare const THEME_COLORS: { dark: string; light: string }
export declare const THEME_COOKIE: string
export declare const THEME_BOOTSTRAP: string
export declare function initTheme(): 'dark' | 'light'
export declare function currentTheme(): 'dark' | 'light'
export declare function setTheme(mode: 'dark' | 'light'): 'dark' | 'light'
export declare function toggleTheme(): 'dark' | 'light'
