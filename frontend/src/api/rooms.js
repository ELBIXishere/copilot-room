import api from './index'

export const roomsApi = {
  getAll() {
    return api.get('/rooms')
  },

  getById(id) {
    return api.get(`/rooms/${id}`)
  },

  create(roomData) {
    return api.post('/rooms', roomData)
  },

  update(id, roomData) {
    return api.put(`/rooms/${id}`, roomData)
  },

  delete(id) {
    return api.delete(`/rooms/${id}`)
  }
}
