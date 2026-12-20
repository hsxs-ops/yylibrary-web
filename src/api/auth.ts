import { requestData } from '@/utils/request'
import type {
  LoginPayload,
  LoginVO,
  PasswordPayload,
  ProfilePayload,
  RegisterPayload,
  UserVO,
} from '@/types/auth'

/** 注册（公开）：POST /api/auth/register */
export function register(payload: RegisterPayload): Promise<UserVO> {
  return requestData<UserVO>({
    url: '/api/auth/register',
    method: 'post',
    data: payload,
    requireAuth: false,
  })
}

/** 登录（公开）：POST /api/auth/login */
export function login(payload: LoginPayload): Promise<LoginVO> {
  return requestData<LoginVO>({
    url: '/api/auth/login',
    method: 'post',
    data: payload,
    requireAuth: false,
  })
}

/** 当前登录用户信息：GET /api/auth/me */
export function getMe(): Promise<UserVO> {
  return requestData<UserVO>({
    url: '/api/auth/me',
    method: 'get',
  })
}

/** 修改密码：PUT /api/auth/password */
export function changePassword(payload: PasswordPayload): Promise<null> {
  return requestData<null>({
    url: '/api/auth/password',
    method: 'put',
    data: payload,
  })
}

/** 更新个人资料：PUT /api/user/profile */
export function updateProfile(payload: ProfilePayload): Promise<UserVO> {
  return requestData<UserVO>({
    url: '/api/user/profile',
    method: 'put',
    data: payload,
  })
}
