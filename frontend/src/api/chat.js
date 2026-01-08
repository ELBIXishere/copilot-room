import api from './index'

export const chatApi = {
  // AI 챗봇 대화
  sendMessage(message, history = []) {
    return api.post('/chat', { message, history })
  },

  // 빠른 검색
  quickSearch(params) {
    return api.post('/chat/quick-search', params)
  },

  // AI 챗봇을 통한 예약 생성
  createReservation(reservationData) {
    return api.post('/chat/reserve', reservationData)
  }
}
