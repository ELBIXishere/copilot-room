import api from './index'

export const reservationsApi = {
  getAll(params = {}) {
    return api.get('/reservations', { params })
  },

  getMy() {
    return api.get('/reservations/my')
  },

  getById(id) {
    return api.get(`/reservations/${id}`)
  },

  create(reservationData) {
    return api.post('/reservations', reservationData)
  },

  update(id, reservationData) {
    return api.put(`/reservations/${id}`, reservationData)
  },

  cancel(id) {
    return api.delete(`/reservations/${id}`)
  }
}
