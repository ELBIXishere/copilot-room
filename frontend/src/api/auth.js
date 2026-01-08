import api from './index'

export const authApi = {
  login(email, password) {
    return api.post('/auth/login', { email, password })
  },

  register(userData) {
    return api.post('/auth/register', userData)
  },

  getMe() {
    return api.get('/auth/me')
  }
}
