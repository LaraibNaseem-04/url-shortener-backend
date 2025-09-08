const { sequelize } = require('../../config/db');
const ShortURL = sequelize.models.ShortURL;
const Click = sequelize.models.Click;
const validator = require('validator');
const crypto = require('crypto');

const DEFAULT_VALIDITY_MINUTES = 30;
const SHORTCODE_MIN = 4;
const SHORTCODE_MAX = 12;
const SHORTCODE_RE = /^[A-Za-z0-9_-]+$/;
const AUTO_LENGTH = 6;

function genShortcode(len = AUTO_LENGTH) {
  const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const bytes = crypto.randomBytes(len);
  let out = '';
  for (let i = 0; i < len; i++) out += alphabet[bytes[i] % alphabet.length];
  return out;
}

function nowUtc() { return new Date(); }
function toIso(dt) { return dt.toISOString().replace(/\.\d{3}Z$/, 'Z'); }

exports.createShorturl = async (req, res) => {
  try {
    const { url, validity, shortcode: custom } = req.body || {};

    if (!url || !validator.isURL(url, { require_protocol: true })) {
      return res.status(400).json({ error: "Field 'url' is required and must include protocol (http/https)" });
    }

    let valid = DEFAULT_VALIDITY_MINUTES;
    if (validity !== undefined && validity !== null) {
      const v = parseInt(validity, 10);
      if (Number.isNaN(v) || v <= 0) {
        return res.status(400).json({ error: "'validity' must be a positive integer (minutes)" });
      }
      valid = v;
    }

    let shortcode = null;

    if (custom) {
      if (typeof custom !== 'string' || custom.length < SHORTCODE_MIN || custom.length > SHORTCODE_MAX) {
        return res.status(400).json({ error: `'shortcode' must be between ${SHORTCODE_MIN} and ${SHORTCODE_MAX} characters` });
      }
      if (!SHORTCODE_RE.test(custom)) {
        return res.status(400).json({ error: 'shortcode may only contain letters, numbers, underscore, or hyphen' });
      }

      const existing = await ShortURL.findOne({
        where: sequelize.where(sequelize.fn('lower', sequelize.col('shortcode')), custom.toLowerCase())
      });
      if (existing) return res.status(409).json({ error: 'shortcode already in use' });

      shortcode = custom;
    } else {
      // auto-generate unique shortcode
      let attempts = 0;
      while (attempts < 8) {
        const candidate = genShortcode(AUTO_LENGTH + Math.floor(attempts / 3));
        const found = await ShortURL.findOne({ where: { shortcode: candidate } });
        if (!found) { shortcode = candidate; break; }
        attempts++;
      }
      if (!shortcode) {
        while (true) {
          const candidate = genShortcode(AUTO_LENGTH + 2);
          const found = await ShortURL.findOne({ where: { shortcode: candidate } });
          if (!found) { shortcode = candidate; break; }
        }
      }
    }

    const created = nowUtc();
    const expires = new Date(created.getTime() + valid * 60 * 1000);

    await ShortURL.create({
      shortcode,
      originalUrl: url,
      createdAtUtc: created,
      expiresAtUtc: expires,
    });

    return res.status(201).json({
      shortLink: `${process.env.BASE_HOST || 'http://localhost:5000'}/${shortcode}`,
      expiry: toIso(expires),
    });
  } catch (err) {
    console.error('Create error', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

exports.redirect = async (req, res) => {
  try {
    const code = req.params.shortcode;
    const short = await ShortURL.findOne({ where: { shortcode: code } });
    if (!short) return res.status(404).json({ error: 'Shortcode not found' });

    const now = nowUtc();
    if (now > new Date(short.expiresAtUtc)) {
      return res.status(410).json({ error: 'Short link has expired' });
    }

    // record click
    try {
      await Click.create({
        shortUrlId: short.id,
        timestampUtc: now,
        referrer: req.get('referer') || req.get('referrer') || null,
        ip: req.ip || req.connection.remoteAddress,
        geo: 'unknown'
      });
    } catch (e) {
      console.error('Click record failed', e);
    }

    return res.redirect(302, short.originalUrl);
  } catch (err) {
    console.error('Redirect error', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getStats = async (req, res) => {
  try {
    const code = req.params.shortcode;
    const short = await ShortURL.findOne({ where: { shortcode: code } });
    if (!short) return res.status(404).json({ error: 'Shortcode not found' });

    const clicks = await Click.findAll({
      where: { shortUrlId: short.id },
      order: [['timestampUtc', 'DESC']]
    });

    return res.json({
      shortcode: short.shortcode,
      originalUrl: short.originalUrl,
      createdAt: toIso(new Date(short.createdAtUtc)),
      expiry: toIso(new Date(short.expiresAtUtc)),
      totalClicks: clicks.length,
      clicks: clicks.map(c => ({
        timestamp: toIso(new Date(c.timestampUtc)),
        referrer: c.referrer,
        ip: c.ip,
        geo: c.geo
      }))
    });
  } catch (err) {
    console.error('Stats error', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};
