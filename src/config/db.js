
const { Sequelize } = require('sequelize');
const fs = require('fs');
const path = require('path');

const dialect = process.env.DATABASE_DIALECT || 'sqlite';
const storage = process.env.DATABASE_STORAGE || './data/shortener.sqlite';


if (dialect === 'sqlite') {
  const dir = path.dirname(storage);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

const sequelize = new Sequelize({ dialect, storage, logging: false });


require('../models/shorturl.model')(sequelize);
require('../models/click.model')(sequelize);

async function initDb() {
  await sequelize.authenticate();
  
  await sequelize.sync();
  console.log('DB connected and synced');
}

module.exports = initDb;        
module.exports.sequelize = sequelize;
