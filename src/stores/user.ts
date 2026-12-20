import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { readStorage, removeStorage, writeStorage } from './persistence'
import type { UserProfile } from '@/types/common'

/** 会话 token 在 localStorage 中的 key（带 feh: 前缀） */
export const TOKEN_STORAGE_KEY = 'token'

function readToken(): string {
  const value = readStorage<string>(TOKEN_STORAGE_KEY, '')
  return typeof value === 'string' ? value : ''
}

/**
 * 用户会话状态（本阶段仅预留 token 读写与清空能力，不实现登录）。
 */
export const useUserStore = defineStore('user', () => {
  const token = ref<string>(readToken())
  const currentUser = ref<UserProfile | null>(null)

  const isLoggedIn = computed(() => token.value.length > 0)

  function setToken(nextToken: string): void {
    const normalized = nextToken.trim()
    token.value = normalized
    if (normalized) {
      writeStorage(TOKEN_STORAGE_KEY, normalized)
    } else {
      removeStorage(TOKEN_STORAGE_KEY)
    }
  }

  function setCurrentUser(user: UserProfile | null): void {
    currentUser.value = user
  }

  /** 清空会话：token、当前用户及本地持久化 */
  function clearSession(): void {
    token.value = ''
    currentUser.value = null
    removeStorage(TOKEN_STORAGE_KEY)
  }

  return {
    token,
    currentUser,
    isLoggedIn,
    setToken,
    setCurrentUser,
    clearSession,
  }
})
