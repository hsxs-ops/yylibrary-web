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
