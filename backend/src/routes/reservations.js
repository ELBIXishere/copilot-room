const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const { Reservation, Room, User } = require('../models');
const { auth } = require('../middleware/auth');

// 예약 목록 조회 (날짜별)
router.get('/', auth, async (req, res, next) => {
  try {
    const { date, room_id } = req.query;
    
    const where = { status: 'confirmed' };
    
    if (date) {
      where.reservation_date = date;
    }
    
    if (room_id) {
      where.room_id = room_id;
    }

    const reservations = await Reservation.findAll({
      where,
      include: [
        { model: Room, as: 'room', attributes: ['id', 'name', 'location'] },
        { model: User, as: 'user', attributes: ['id', 'name', 'department'] }
      ],
      order: [['reservation_date', 'ASC'], ['start_time', 'ASC']]
    });

    res.json({
      success: true,
      data: { reservations }
    });
  } catch (error) {
    next(error);
  }
});

// 내 예약 목록 조회
router.get('/my', auth, async (req, res, next) => {
  try {
    const reservations = await Reservation.findAll({
      where: {
        user_id: req.userId,
        status: 'confirmed'
      },
      include: [
        { model: Room, as: 'room', attributes: ['id', 'name', 'location'] }
      ],
      order: [['reservation_date', 'DESC'], ['start_time', 'ASC']]
    });

    res.json({
      success: true,
      data: { reservations }
    });
  } catch (error) {
    next(error);
  }
});

// 예약 상세 조회
router.get('/:id', auth, async (req, res, next) => {
  try {
    const reservation = await Reservation.findByPk(req.params.id, {
      include: [
        { model: Room, as: 'room' },
        { model: User, as: 'user', attributes: ['id', 'name', 'email', 'department'] }
      ]
    });
    
    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: '예약을 찾을 수 없습니다.'
      });
    }

    res.json({
      success: true,
      data: { reservation }
    });
  } catch (error) {
    next(error);
  }
});

// 30분 단위 시간 유효성 검사
const isValidTimeSlot = (time) => {
  const [hours, minutes] = time.split(':').map(Number);
  return minutes === 0 || minutes === 30;
};

// 시간 충돌 검사
const checkTimeConflict = async (roomId, date, startTime, endTime, excludeId = null) => {
  const where = {
    room_id: roomId,
    reservation_date: date,
    status: 'confirmed',
    [Op.or]: [
      {
        start_time: { [Op.lt]: endTime },
        end_time: { [Op.gt]: startTime }
      }
    ]
  };

  if (excludeId) {
    where.id = { [Op.ne]: excludeId };
  }

  const conflict = await Reservation.findOne({ where });
  return conflict;
};

// 예약 생성
router.post('/', auth, async (req, res, next) => {
  try {
    const { room_id, title, description, reservation_date, start_time, end_time, attendees_count } = req.body;

    // 필수 필드 확인
    if (!room_id || !title || !reservation_date || !start_time || !end_time) {
      return res.status(400).json({
        success: false,
        message: '필수 필드를 모두 입력해주세요.'
      });
    }

    // 30분 단위 검증
    if (!isValidTimeSlot(start_time) || !isValidTimeSlot(end_time)) {
      return res.status(400).json({
        success: false,
        message: '시간은 30분 단위로 입력해주세요. (예: 09:00, 09:30)'
      });
    }

    // 시간 순서 검증
    if (start_time >= end_time) {
      return res.status(400).json({
        success: false,
        message: '종료 시간은 시작 시간보다 늦어야 합니다.'
      });
    }

    // 회의실 존재 확인
    const room = await Room.findByPk(room_id);
    if (!room || !room.is_active) {
      return res.status(404).json({
        success: false,
        message: '유효하지 않은 회의실입니다.'
      });
    }

    // 시간 충돌 검사
    const conflict = await checkTimeConflict(room_id, reservation_date, start_time, end_time);
    if (conflict) {
      return res.status(409).json({
        success: false,
        message: '해당 시간에 이미 예약이 있습니다.',
        data: {
          conflicting_reservation: {
            title: conflict.title,
            start_time: conflict.start_time,
            end_time: conflict.end_time
          }
        }
      });
    }

    // 예약 생성
    const reservation = await Reservation.create({
      room_id,
      user_id: req.userId,
      title,
      description,
      reservation_date,
      start_time,
      end_time,
      attendees_count: attendees_count || 1
    });

    // 연관 데이터 포함하여 반환
    const createdReservation = await Reservation.findByPk(reservation.id, {
      include: [
        { model: Room, as: 'room', attributes: ['id', 'name', 'location'] },
        { model: User, as: 'user', attributes: ['id', 'name', 'department'] }
      ]
    });

    res.status(201).json({
      success: true,
      message: '예약이 완료되었습니다.',
      data: { reservation: createdReservation }
    });
  } catch (error) {
    next(error);
  }
});

// 예약 수정
router.put('/:id', auth, async (req, res, next) => {
  try {
    const reservation = await Reservation.findByPk(req.params.id);
    
    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: '예약을 찾을 수 없습니다.'
      });
    }

    // 본인 예약인지 확인
    if (reservation.user_id !== req.userId && !req.user.is_admin) {
      return res.status(403).json({
        success: false,
        message: '본인의 예약만 수정할 수 있습니다.'
      });
    }

    const { title, description, reservation_date, start_time, end_time, attendees_count } = req.body;

    // 시간 변경 시 유효성 검사
    const newStartTime = start_time || reservation.start_time;
    const newEndTime = end_time || reservation.end_time;
    const newDate = reservation_date || reservation.reservation_date;

    if (start_time || end_time) {
      if (!isValidTimeSlot(newStartTime) || !isValidTimeSlot(newEndTime)) {
        return res.status(400).json({
          success: false,
          message: '시간은 30분 단위로 입력해주세요.'
        });
      }

      if (newStartTime >= newEndTime) {
        return res.status(400).json({
          success: false,
          message: '종료 시간은 시작 시간보다 늦어야 합니다.'
        });
      }

      // 시간 충돌 검사 (자기 자신 제외)
      const conflict = await checkTimeConflict(
        reservation.room_id,
        newDate,
        newStartTime,
        newEndTime,
        reservation.id
      );

      if (conflict) {
        return res.status(409).json({
          success: false,
          message: '해당 시간에 이미 예약이 있습니다.'
        });
      }
    }

    await reservation.update({
      title: title ?? reservation.title,
      description: description ?? reservation.description,
      reservation_date: newDate,
      start_time: newStartTime,
      end_time: newEndTime,
      attendees_count: attendees_count ?? reservation.attendees_count
    });

    const updatedReservation = await Reservation.findByPk(reservation.id, {
      include: [
        { model: Room, as: 'room', attributes: ['id', 'name', 'location'] },
        { model: User, as: 'user', attributes: ['id', 'name', 'department'] }
      ]
    });

    res.json({
      success: true,
      message: '예약이 수정되었습니다.',
      data: { reservation: updatedReservation }
    });
  } catch (error) {
    next(error);
  }
});

// 예약 취소
router.delete('/:id', auth, async (req, res, next) => {
  try {
    const reservation = await Reservation.findByPk(req.params.id);
    
    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: '예약을 찾을 수 없습니다.'
      });
    }

    // 본인 예약인지 확인
    if (reservation.user_id !== req.userId && !req.user.is_admin) {
      return res.status(403).json({
        success: false,
        message: '본인의 예약만 취소할 수 있습니다.'
      });
    }

    await reservation.update({ status: 'cancelled' });

    res.json({
      success: true,
      message: '예약이 취소되었습니다.'
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
