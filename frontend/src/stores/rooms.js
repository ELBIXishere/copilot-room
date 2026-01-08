import { defineStore } from 'pinia'
import { ref } from 'vue'
import { roomsApi } from '@/api/rooms'

export const useRoomsStore = defineStore('rooms', () => {
  const rooms = ref([])
  const loading = ref(false)
  const error = ref(null)

  async function fetchRooms() {
    loading.value = true
    error.value = null

    try {
      const response = await roomsApi.getAll()
      rooms.value = response.data.data.rooms
    } catch (err) {
      error.value = err.response?.data?.message || '회의실 목록을 불러오는데 실패했습니다.'
    } finally {
      loading.value = false
    }
  }

  async function createRoom(roomData) {
    try {
      const response = await roomsApi.create(roomData)
      rooms.value.push(response.data.data.room)
      return { success: true, room: response.data.data.room }
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || '회의실 생성에 실패했습니다.'
      }
    }
  }

  async function updateRoom(id, roomData) {
    try {
      const response = await roomsApi.update(id, roomData)
      const index = rooms.value.findIndex(r => r.id === id)
      if (index !== -1) {
        rooms.value[index] = response.data.data.room
      }
      return { success: true, room: response.data.data.room }
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || '회의실 수정에 실패했습니다.'
      }
    }
  }

  async function deleteRoom(id) {
    try {
      await roomsApi.delete(id)
      rooms.value = rooms.value.filter(r => r.id !== id)
      return { success: true }
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || '회의실 삭제에 실패했습니다.'
      }
    }
  }

  return {
    rooms,
    loading,
    error,
    fetchRooms,
    createRoom,
    updateRoom,
    deleteRoom
  }
})
