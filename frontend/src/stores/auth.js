import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { authApi } from '@/api/auth'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const token = ref(localStorage.getItem('token'))

  const isAuthenticated = computed(() => !!token.value)
  const isAdmin = computed(() => user.value?.is_admin || false)

  async function login(email, password) {
    try {
      const response = await authApi.login(email, password)
      const { user: userData, token: authToken } = response.data.data

      user.value = userData
      token.value = authToken
      localStorage.setItem('token', authToken)

      return { success: true }
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || '로그인에 실패했습니다.'
      }
    }
  }

  async function register(userData) {
    try {
      const response = await authApi.register(userData)
      const { user: newUser, token: authToken } = response.data.data

      user.value = newUser
      token.value = authToken
      localStorage.setItem('token', authToken)

      return { success: true }
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || '회원가입에 실패했습니다.'
      }
    }
  }

  async function fetchUser() {
    if (!token.value) return

    try {
      const response = await authApi.getMe()
      user.value = response.data.data.user
    } catch (error) {
      logout()
    }
  }

  function logout() {
    user.value = null
    token.value = null
    localStorage.removeItem('token')
  }

  // 초기화: 토큰이 있으면 사용자 정보 불러오기
  if (token.value) {
    fetchUser()
  }

  return {
    user,
    token,
    isAuthenticated,
    isAdmin,
    login,
    register,
    fetchUser,
    logout
  }
})
