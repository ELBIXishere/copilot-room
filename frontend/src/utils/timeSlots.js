import { format, addMinutes, parse, isBefore, isEqual } from 'date-fns'

/**
 * 30분 단위 타임슬롯 생성
 * @param {number} startHour - 시작 시간 (0-23)
 * @param {number} endHour - 종료 시간 (0-23)
 * @param {number} intervalMinutes - 간격 (기본 30분)
 * @returns {Array} 타임슬롯 배열
 */
export function generateTimeSlots(startHour = 9, endHour = 18, intervalMinutes = 30) {
  const slots = []
  let currentTime = parse(`${startHour}:00`, 'H:mm', new Date())
  const endTime = parse(`${endHour}:00`, 'H:mm', new Date())
  let index = 0

  while (isBefore(currentTime, endTime) || isEqual(currentTime, endTime)) {
    const nextTime = addMinutes(currentTime, intervalMinutes)
    
    if (isBefore(endTime, nextTime) && !isEqual(currentTime, endTime)) {
      break
    }

    slots.push({
      index,
      startTime: format(currentTime, 'HH:mm'),
      endTime: format(nextTime, 'HH:mm'),
      label: format(currentTime, 'HH:mm'),
      hour: currentTime.getHours(),
      minute: currentTime.getMinutes(),
      isHalfHour: currentTime.getMinutes() === 30
    })
    
    currentTime = nextTime
    index++
  }
  
  return slots
}

/**
 * 예약이 해당 슬롯과 겹치는지 확인
 * @param {Object} slot - 타임슬롯 객체
 * @param {Array} reservations - 예약 배열
 * @returns {Object|null} 겹치는 예약 또는 null
 */
export function getOverlappingReservation(slot, reservations) {
  return reservations.find(reservation => {
    const slotStart = slot.startTime
    const slotEnd = slot.endTime
    const resStart = reservation.start_time.substring(0, 5)
    const resEnd = reservation.end_time.substring(0, 5)
    
    return slotStart >= resStart && slotStart < resEnd
  }) || null
}

/**
 * 연속 슬롯 선택 범위 계산
 * @param {Object} startSlot - 시작 슬롯
 * @param {Object} endSlot - 종료 슬롯
 * @param {Array} allSlots - 전체 슬롯 배열
 * @returns {Array} 선택된 슬롯 범위
 */
export function getSlotRange(startSlot, endSlot, allSlots) {
  const startIndex = Math.min(startSlot.index, endSlot.index)
  const endIndex = Math.max(startSlot.index, endSlot.index)
  return allSlots.slice(startIndex, endIndex + 1)
}

/**
 * 시간 문자열 포맷팅
 * @param {string} time - HH:mm:ss 형식의 시간
 * @returns {string} HH:mm 형식의 시간
 */
export function formatTime(time) {
  if (!time) return ''
  return time.substring(0, 5)
}
