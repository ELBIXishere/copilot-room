import { defineStore } from 'pinia'
import { ref } from 'vue'
import { reservationsApi } from '@/api/reservations'

export const useReservationsStore = defineStore('reservations', () => {
  const reservations = ref([])
  const myReservations = ref([])
  const loading = ref(false)
  const error = ref(null)

  async function fetchReservations(params = {}) {
    loading.value = true
    error.value = null

    try {
      const response = await reservationsApi.getAll(params)
      reservations.value = response.data.data.reservations
    } catch (err) {
      error.value = err.response?.data?.message || '예약 목록을 불러오는데 실패했습니다.'
    } finally {
      loading.value = false
    }
  }

  async function fetchMyReservations() {
    loading.value = true
    error.value = null

    try {
      const response = await reservationsApi.getMy()
      myReservations.value = response.data.data.reservations
    } catch (err) {
      error.value = err.response?.data?.message || '내 예약 목록을 불러오는데 실패했습니다.'
    } finally {
      loading.value = false
    }
  }

  async function createReservation(reservationData) {
    try {
      const response = await reservationsApi.create(reservationData)
      reservations.value.push(response.data.data.reservation)
      return { success: true, reservation: response.data.data.reservation }
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || '예약에 실패했습니다.'
      }
    }
  }

  async function cancelReservation(id) {
    try {
      await reservationsApi.cancel(id)
      reservations.value = reservations.value.filter(r => r.id !== id)
      myReservations.value = myReservations.value.filter(r => r.id !== id)
      return { success: true }
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || '예약 취소에 실패했습니다.'
      }
    }
  }

  return {
    reservations,
    myReservations,
    loading,
    error,
    fetchReservations,
    fetchMyReservations,
    createReservation,
    cancelReservation
  }
})
