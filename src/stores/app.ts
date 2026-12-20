import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { readStorage, writeStorage } from './persistence'
import { useUserStore } from './user'

export type ThemeMode = 'light' | 'dark'

const SIDEBAR_STORAGE_KEY = 'app:sidebar-collapsed'
const THEME_STORAGE_KEY = 'app:theme'

function readTheme(): ThemeMode {
  const value = readStorage<string>(THEME_STORAGE_KEY, 'light')
  return value === 'dark' ? 'dark' : 'light'
}

/**
 * 应用级 UI 状态：侧栏折叠、主题，以及基于 user store token 的登录态。
 */
export const useAppStore = defineStore('app', () => {
  const userStore = useUserStore()

  const isAuthenticated = computed(() => Boolean(userStore.token))

  const sidebarCollapsed = ref<boolean>(readStorage<boolean>(SIDEBAR_STORAGE_KEY, false))
  const theme = ref<ThemeMode>(readTheme())

  function setSidebarCollapsed(collapsed: boolean): void {
    sidebarCollapsed.value = collapsed
    writeStorage(SIDEBAR_STORAGE_KEY, collapsed)
  }

  function toggleSidebar(): void {
    setSidebarCollapsed(!sidebarCollapsed.value)
  }

  function setTheme(nextTheme: ThemeMode): void {
    theme.value = nextTheme
    writeStorage(THEME_STORAGE_KEY, nextTheme)
  }

  function toggleTheme(): void {
    setTheme(theme.value === 'dark' ? 'light' : 'dark')
  }

  return {
    isAuthenticated,
    sidebarCollapsed,
    theme,
    setSidebarCollapsed,
    toggleSidebar,
    setTheme,
    toggleTheme,
  }
})
