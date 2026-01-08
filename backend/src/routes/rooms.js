const express = require('express');
const router = express.Router();
const { Room, Reservation } = require('../models');
const { auth } = require('../middleware/auth');

// 모든 회의실 조회
router.get('/', auth, async (req, res, next) => {
  try {
    const rooms = await Room.findAll({
      where: { is_active: true },
      order: [['name', 'ASC']]
    });

    res.json({
      success: true,
      data: { rooms }
    });
  } catch (error) {
    next(error);
  }
});

// 회의실 상세 조회
router.get('/:id', auth, async (req, res, next) => {
  try {
    const room = await Room.findByPk(req.params.id);
    
    if (!room) {
      return res.status(404).json({
        success: false,
        message: '회의실을 찾을 수 없습니다.'
      });
    }

    res.json({
      success: true,
      data: { room }
    });
  } catch (error) {
    next(error);
  }
});

// 회의실 생성
router.post('/', auth, async (req, res, next) => {
  try {
    const { name, location, capacity, description, amenities } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: '회의실 이름은 필수입니다.'
      });
    }

    const room = await Room.create({
      name,
      location,
      capacity: capacity || 10,
      description,
      amenities: amenities || []
    });

    res.status(201).json({
      success: true,
      message: '회의실이 생성되었습니다.',
      data: { room }
    });
  } catch (error) {
    next(error);
  }
});

// 회의실 수정
router.put('/:id', auth, async (req, res, next) => {
  try {
    const room = await Room.findByPk(req.params.id);
    
    if (!room) {
      return res.status(404).json({
        success: false,
        message: '회의실을 찾을 수 없습니다.'
      });
    }

    const { name, location, capacity, description, amenities, is_active } = req.body;

    await room.update({
      name: name ?? room.name,
      location: location ?? room.location,
      capacity: capacity ?? room.capacity,
      description: description ?? room.description,
      amenities: amenities ?? room.amenities,
      is_active: is_active ?? room.is_active
    });

    res.json({
      success: true,
      message: '회의실이 수정되었습니다.',
      data: { room }
    });
  } catch (error) {
    next(error);
  }
});

// 회의실 삭제
router.delete('/:id', auth, async (req, res, next) => {
  try {
    const room = await Room.findByPk(req.params.id);
    
    if (!room) {
      return res.status(404).json({
        success: false,
        message: '회의실을 찾을 수 없습니다.'
      });
    }

    // 향후 예약이 있는지 확인
    const futureReservations = await Reservation.count({
      where: {
        room_id: room.id,
        status: 'confirmed'
      }
    });

    if (futureReservations > 0) {
      // 소프트 삭제 (비활성화)
      await room.update({ is_active: false });
      return res.json({
        success: true,
        message: '회의실이 비활성화되었습니다. (예약이 존재하여 완전 삭제되지 않음)'
      });
    }

    await room.destroy();

    res.json({
      success: true,
      message: '회의실이 삭제되었습니다.'
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
