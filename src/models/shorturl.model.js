// src/models/shorturl.model.js
const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  sequelize.define('ShortURL', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    shortcode: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    originalUrl: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    createdAtUtc: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    expiresAtUtc: {
      type: DataTypes.DATE,
      allowNull: false,
    },
  });
};
