const sequelize = require('../config/database');
const User = require('./User');
const Room = require('./Room');
const Reservation = require('./Reservation');

// Associations
User.hasMany(Reservation, { foreignKey: 'user_id', as: 'reservations' });
Reservation.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

Room.hasMany(Reservation, { foreignKey: 'room_id', as: 'reservations' });
Reservation.belongsTo(Room, { foreignKey: 'room_id', as: 'room' });

module.exports = {
  sequelize,
  User,
  Room,
  Reservation
};
