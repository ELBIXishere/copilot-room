const express = require('express');
const router = express.Router();
const { Room, Reservation, User } = require('../models');
const { Op } = require('sequelize');
const { format, addDays, startOfWeek, endOfWeek, parseISO, parse, isValid } = require('date-fns');
const { ko } = require('date-fns/locale');
const { auth } = require('../middleware/auth');

const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

// 이번 주 날짜 범위 가져오기
function getThisWeekRange() {
  const today = new Date();
  const start = startOfWeek(today, { weekStartsOn: 1 }); // 월요일 시작
  const end = endOfWeek(today, { weekStartsOn: 1 }); // 일요일 끝
  return { start, end };
}

// 회의실 및 예약 정보 조회
async function getRoomAndReservationInfo(filters = {}) {
  const { start, end } = getThisWeekRange();
  
  // 회의실 목록 조회
  const roomWhere = {};
  if (filters.minCapacity) {
    roomWhere.capacity = { [Op.gte]: filters.minCapacity };
  }
  
  const rooms = await Room.findAll({
    where: roomWhere,
    order: [['name', 'ASC']]
  });

  // 이번 주 예약 조회
  const reservations = await Reservation.findAll({
    where: {
      reservation_date: {
        [Op.between]: [format(start, 'yyyy-MM-dd'), format(end, 'yyyy-MM-dd')]
      }
    },
    include: [{ model: Room, as: 'room' }],
    order: [['reservation_date', 'ASC'], ['start_time', 'ASC']]
  });

  return { rooms, reservations, weekStart: start, weekEnd: end };
}

// 가용 시간 슬롯 찾기
function findAvailableSlots(rooms, reservations, targetDate = null) {
  const timeSlots = [];
  for (let h = 9; h < 18; h++) {
    for (let m = 0; m < 60; m += 30) {
      timeSlots.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    }
  }
  timeSlots.push('18:00');

  const availableSlots = {};
  
  rooms.forEach(room => {
    availableSlots[room.id] = {
      room: room,
      slots: {}
    };
    
    // 이번 주 각 날짜별로
    const { start, end } = getThisWeekRange();
    let currentDate = start;
    
    while (currentDate <= end) {
      const dateStr = format(currentDate, 'yyyy-MM-dd');
      
      // 특정 날짜만 필터링
      if (targetDate && dateStr !== targetDate) {
        currentDate = addDays(currentDate, 1);
        continue;
      }
      
      const dayReservations = reservations.filter(
        r => r.room_id === room.id && r.reservation_date === dateStr
      );
      
      const availableTimes = timeSlots.filter(slot => {
        const slotTime = slot + ':00';
        return !dayReservations.some(r => {
          return slotTime >= r.start_time && slotTime < r.end_time;
        });
      });
      
      if (availableTimes.length > 0) {
        availableSlots[room.id].slots[dateStr] = availableTimes;
      }
      
      currentDate = addDays(currentDate, 1);
    }
  });

  return availableSlots;
}

// 시스템 프롬프트 생성
function createSystemPrompt(rooms, reservations, availableSlots) {
  const { start, end } = getThisWeekRange();
  
  let roomInfo = rooms.map(r => 
    `- ID:${r.id} ${r.name}: 위치 ${r.location || '미지정'}, 수용인원 ${r.capacity}명, 편의시설: ${r.amenities?.join(', ') || '없음'}`
  ).join('\n');

  let availabilityInfo = '';
  Object.values(availableSlots).forEach(({ room, slots }) => {
    const slotDates = Object.keys(slots);
    if (slotDates.length > 0) {
      availabilityInfo += `\n[${room.name}] (${room.capacity}명)\n`;
      slotDates.forEach(date => {
        const dayName = format(parseISO(date), 'M/d (EEE)', { locale: ko });
        const times = slots[date];
        // 연속 시간대 그룹화
        if (times.length > 0) {
          availabilityInfo += `  ${dayName}: ${times.slice(0, 5).join(', ')}${times.length > 5 ? ' 외 ' + (times.length - 5) + '개' : ''}\n`;
        }
      });
    }
  });

  const today = format(new Date(), 'yyyy년 M월 d일 (EEE)', { locale: ko });

  return `당신은 회의실 예약을 도와주는 친절한 AI 어시스턴트입니다.
오늘 날짜: ${today}
이번 주 범위: ${format(start, 'M/d (EEE)', { locale: ko })} ~ ${format(end, 'M/d (EEE)', { locale: ko })}

## 등록된 회의실 목록
${roomInfo}

## 이번 주 예약 가능한 시간대
${availabilityInfo || '현재 조회된 가용 시간이 없습니다.'}

## 응답 지침
1. 사용자의 요청(인원, 날짜, 시간, 필요 시설 등)을 파악하세요.
2. 적합한 회의실과 가용 시간을 추천해주세요.
3. 사용자가 예약을 원하면 (예약해줘, 예약하고 싶어, 예약 부탁해 등) 반드시 아래 JSON 형식으로 예약 정보를 응답 마지막에 포함하세요.
4. 한국어로 친절하고 간결하게 답변하세요.
5. 시간은 30분 단위로만 예약 가능합니다 (09:00, 09:30, 10:00, ..., 18:00).

## 예약 요청 시 필수 응답 형식
사용자가 예약을 원할 때, 응답 마지막에 반드시 다음 JSON을 포함하세요:
\`\`\`json
{"reservation": {"roomId": 회의실ID숫자, "roomName": "회의실명", "date": "YYYY-MM-DD", "startTime": "HH:MM", "endTime": "HH:MM", "title": "회의 제목"}}
\`\`\`

예시:
\`\`\`json
{"reservation": {"roomId": 1, "roomName": "대회의실 A", "date": "2026-01-09", "startTime": "10:00", "endTime": "12:00", "title": "팀 회의"}}
\`\`\`

중요: 
- 예약 정보를 수집하지 않고 바로 예약하려면 기본 제목 "회의"를 사용하세요.
- 날짜가 명확하지 않으면 오늘 또는 내일로 가정하세요.
- 시간이 명확하지 않으면 적절한 시간을 추천하세요.
- 회의실 ID는 위 목록에서 확인하세요.`;
}

// AI 응답에서 예약 정보 추출
function extractReservationFromResponse(aiMessage) {
  try {
    // JSON 블록 찾기
    const jsonMatch = aiMessage.match(/```json\s*([\s\S]*?)\s*```/);
    if (jsonMatch) {
      const jsonStr = jsonMatch[1].trim();
      const parsed = JSON.parse(jsonStr);
      if (parsed.reservation) {
        return parsed.reservation;
      }
    }
    
    // 인라인 JSON 찾기
    const inlineMatch = aiMessage.match(/\{"reservation":\s*\{[^}]+\}\}/);
    if (inlineMatch) {
      const parsed = JSON.parse(inlineMatch[0]);
      if (parsed.reservation) {
        return parsed.reservation;
      }
    }
  } catch (e) {
    console.error('Failed to parse reservation JSON:', e);
  }
  return null;
}

// AI 응답에서 JSON 부분 제거
function cleanAiMessage(aiMessage) {
  return aiMessage
    .replace(/```json\s*[\s\S]*?\s*```/g, '')
    .replace(/\{"reservation":\s*\{[^}]+\}\}/g, '')
    .trim();
}

// 챗봇 대화 API
router.post('/', auth, async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    if (!message) {
      return res.status(400).json({ message: '메시지를 입력해주세요.' });
    }

    if (!GROQ_API_KEY) {
      return res.status(500).json({ message: 'AI 서비스가 설정되지 않았습니다.' });
    }

    // 인원수 파싱 (메시지에서 추출)
    const capacityMatch = message.match(/(\d+)\s*명/);
    const minCapacity = capacityMatch ? parseInt(capacityMatch[1]) : null;

    // 회의실 및 예약 정보 조회
    const { rooms, reservations } = await getRoomAndReservationInfo({ minCapacity });
    const availableSlots = findAvailableSlots(rooms, reservations);
    
    // 시스템 프롬프트 생성
    const systemPrompt = createSystemPrompt(rooms, reservations, availableSlots);

    // 대화 기록 구성
    const messages = [
      { role: 'system', content: systemPrompt },
      ...history.slice(-10), // 최근 10개 대화만 유지
      { role: 'user', content: message }
    ];

    // Groq API 호출
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: messages,
        temperature: 0.7,
        max_tokens: 1024
      })
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('Groq API Error:', errorData);
      return res.status(500).json({ message: 'AI 서비스 오류가 발생했습니다.' });
    }

    const data = await response.json();
    const aiMessage = data.choices[0]?.message?.content || '응답을 생성할 수 없습니다.';

    // 예약 정보 추출
    const reservation = extractReservationFromResponse(aiMessage);
    const cleanedMessage = cleanAiMessage(aiMessage);

    const result = {
      message: cleanedMessage,
      roomsCount: rooms.length
    };

    if (reservation) {
      result.reservation = reservation;
    }

    res.json(result);

  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ message: '서버 오류가 발생했습니다.' });
  }
});

// 빠른 추천 API (특정 조건으로 검색)
router.post('/quick-search', auth, async (req, res) => {
  try {
    const { capacity, date, duration } = req.body;

    const { rooms, reservations } = await getRoomAndReservationInfo({ 
      minCapacity: capacity 
    });
    
    const availableSlots = findAvailableSlots(rooms, reservations, date);

    // 결과 정리
    const recommendations = [];
    Object.values(availableSlots).forEach(({ room, slots }) => {
      Object.entries(slots).forEach(([slotDate, times]) => {
        if (times.length >= (duration || 1)) {
          recommendations.push({
            room: {
              id: room.id,
              name: room.name,
              location: room.location,
              capacity: room.capacity
            },
            date: slotDate,
            availableTimes: times
          });
        }
      });
    });

    res.json({ recommendations });

  } catch (error) {
    console.error('Quick search error:', error);
    res.status(500).json({ message: '서버 오류가 발생했습니다.' });
  }
});

// 챗봇을 통한 예약 생성 API
router.post('/reserve', auth, async (req, res) => {
  try {
    const { roomId, roomName, date, startTime, endTime, title } = req.body;
    const userId = req.user.id;

    // 필수 필드 검증
    if (!roomId || !date || !startTime || !endTime) {
      return res.status(400).json({ 
        success: false,
        message: '필수 예약 정보가 누락되었습니다.' 
      });
    }

    // 회의실 존재 확인
    const room = await Room.findByPk(roomId);
    if (!room) {
      return res.status(404).json({ 
        success: false,
        message: '해당 회의실을 찾을 수 없습니다.' 
      });
    }

    // 시간 형식 변환 (HH:MM -> HH:MM:SS)
    const formattedStartTime = startTime.length === 5 ? `${startTime}:00` : startTime;
    const formattedEndTime = endTime.length === 5 ? `${endTime}:00` : endTime;

    // 시간 유효성 검사
    if (formattedStartTime >= formattedEndTime) {
      return res.status(400).json({ 
        success: false,
        message: '종료 시간은 시작 시간보다 늦어야 합니다.' 
      });
    }

    // 중복 예약 확인
    const conflictingReservation = await Reservation.findOne({
      where: {
        room_id: roomId,
        reservation_date: date,
        [Op.or]: [
          {
            start_time: { [Op.lt]: formattedEndTime },
            end_time: { [Op.gt]: formattedStartTime }
          }
        ]
      }
    });

    if (conflictingReservation) {
      return res.status(409).json({ 
        success: false,
        message: '해당 시간대에 이미 예약이 있습니다.' 
      });
    }

    // 예약 생성
    const reservation = await Reservation.create({
      user_id: userId,
      room_id: roomId,
      title: title || '회의',
      reservation_date: date,
      start_time: formattedStartTime,
      end_time: formattedEndTime,
      attendees_count: 1
    });

    res.json({ 
      success: true,
      message: '예약이 완료되었습니다.',
      reservation: {
        id: reservation.id,
        roomName: room.name,
        date,
        startTime,
        endTime,
        title: reservation.title
      }
    });

  } catch (error) {
    console.error('Reserve error:', error);
    res.status(500).json({ 
      success: false,
      message: '예약 중 오류가 발생했습니다.' 
    });
  }
});

module.exports = router;
