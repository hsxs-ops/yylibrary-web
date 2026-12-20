import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { readStorage, removeStorage, writeStorage } from './persistence'
import { getMe, login as loginApi } from '@/api/auth'
import type { LoginPayload, LoginVO, UserVO } from '@/types/auth'
import type { UserRole } from '@/types/common'

/** 会话 token 在 localStorage 中的 key（带 feh: 前缀） */
export const TOKEN_STORAGE_KEY = 'token'
/** 当前用户信息在 localStorage 中的 key（带 feh: 前缀） */
export const USER_STORAGE_KEY = 'user'

function readToken(): string {
  const value = readStorage<string>(TOKEN_STORAGE_KEY, '')
  return typeof value === 'string' ? value : ''
}

function readUser(): UserVO | null {
  const value = readStorage<UserVO | null>(USER_STORAGE_KEY, null)
  if (value && typeof value === 'object' && typeof value.id === 'number' && typeof value.username === 'string') {
    return value
  }
  return null
}

/**
 * 用户会话状态：token、当前用户信息与登录 / 登出 / 拉取当前用户。
 */
export const useUserStore = defineStore('user', () => {
  const token = ref<string>(readToken())
  const user = ref<UserVO | null>(readUser())

  const isLoggedIn = computed(() => token.value.length > 0)
  const role = computed<UserRole | null>(() => user.value?.role ?? null)
  const isLibrarian = computed(() => role.value === 'LIBRARIAN')
  /** 兼容旧字段名 */
  const currentUser = computed(() => user.value)

  function setToken(nextToken: string): void {
    const normalized = nextToken.trim()
    token.value = normalized
    if (normalized) {
      writeStorage(TOKEN_STORAGE_KEY, normalized)
    } else {
      removeStorage(TOKEN_STORAGE_KEY)
    }
  }

  function setUser(nextUser: UserVO | null): void {
    user.value = nextUser
    if (nextUser) {
      writeStorage(USER_STORAGE_KEY, nextUser)
    } else {
      removeStorage(USER_STORAGE_KEY)
    }
  }

  /** 兼容旧方法名 */
  function setCurrentUser(nextUser: UserVO | null): void {
    setUser(nextUser)
  }

  /** 清空会话：同时清 token 与 user 及其本地持久化 */
  function clearSession(): void {
    token.value = ''
    user.value = null
    removeStorage(TOKEN_STORAGE_KEY)
    removeStorage(USER_STORAGE_KEY)
  }

  /** 登录：调登录接口成功后写入 token 与用户信息 */
  async function login(payload: LoginPayload): Promise<LoginVO> {
    const result = await loginApi(payload)
    setToken(result.token)
    setUser(result.user)
    return result
  }

  /** 退出登录：清空会话并跳转登录页 */
  async function logout(): Promise<void> {
    clearSession()
    const { default: router } = await import('@/router')
    await router.replace('/login')
  }

  /** 拉取当前登录用户：token 存在且 user 为空时调 /api/auth/me 回填；失败清会话并返回 null */
  async function loadMe(): Promise<UserVO | null> {
    if (!token.value) return null
    if (user.value) return user.value
    try {
      const me = await getMe()
      // 请求期间可能已退出登录，避免回填过期用户
      if (!token.value) return null
      setUser(me)
      return me
    } catch {
      clearSession()
      return null
    }
  }

  return {
    token,
    user,
    currentUser,
    isLoggedIn,
    role,
    isLibrarian,
    setToken,
    setUser,
    setCurrentUser,
    clearSession,
    login,
    logout,
    loadMe,
  }
})
