// src/models/click.model.js
const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  sequelize.define('Click', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    shortUrlId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'ShortURLs', // 'ShortURLs' is the table name for the ShortURL model
        key: 'id',
      },
    },
    timestampUtc: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    referrer: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    ip: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    geo: {
        type: DataTypes.STRING,
        allowNull: true,
      },
  });
};
