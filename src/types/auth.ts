export interface UserVO {
  id: number
  username: string
  realName: string | null
  phone: string | null
  email: string | null
  role: 'READER' | 'LIBRARIAN'
  status: 0 | 1
  createTime: string
}

export interface LoginVO {
  token: string
  user: UserVO
}

export interface LoginPayload {
  username: string
  password: string
  /** Cloudflare Turnstile 人机验证 token（仅在启用人机验证时携带，单次有效） */
  turnstileToken?: string
}

export interface RegisterPayload {
  username: string
  password: string
  realName?: string
  phone?: string
  email?: string
}

export interface PasswordPayload {
  oldPassword: string
  newPassword: string
}

export interface ProfilePayload {
  realName?: string
  phone?: string
  email?: string
}
