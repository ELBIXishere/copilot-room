const express = require('express');
const router = express.Router();

const authRoutes = require('./auth');
const roomRoutes = require('./rooms');
const reservationRoutes = require('./reservations');
const chatRoutes = require('./chat');

router.use('/auth', authRoutes);
router.use('/rooms', roomRoutes);
router.use('/reservations', reservationRoutes);
router.use('/chat', chatRoutes);

module.exports = router;
