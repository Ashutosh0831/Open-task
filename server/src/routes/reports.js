const express = require('express');
const { ObjectId } = require('mongodb');
const { getDb } = require('../db');
const ApiError = require('../utils/ApiError');
const { isValidDate, monthToDate, previousMonth } = require('../utils/dates');
const { SLOT_ORDER } = require('../utils/slots');

const router = express.Router();

const RANGES = {
  daily: (date) => ({ from: date, to: date }),
  'month-to-date': monthToDate,
  monthly: previousMonth,
};

router.get('/:type', async (req, res) => {
  const { type } = req.params;
  if (!Object.hasOwn(RANGES, type)) throw new ApiError(404, 'Report not found.');

  const { date } = req.query;
  if (!isValidDate(date)) throw new ApiError(400, 'Please choose a valid date.', 'date');

  const { from, to } = RANGES[type](date);
  const readings = await getDb()
    .collection('readings')
    .find({
      user_id: new ObjectId(req.userId),
      date: { $gte: from, $lte: to },
    })
    .toArray();
  const values = readings.map((reading) => reading.value);
  const summary = {
    highest: values.length ? Math.max(...values) : null,
    lowest: values.length ? Math.min(...values) : null,
    average: values.length
      ? Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10
      : null,
    count: readings.length,
  };
  const orderedReadings = readings
    .map((reading) => ({
      id: reading._id.toString(),
      date: reading.date,
      slot: reading.slot,
      value: reading.value,
    }))
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) || SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot)
    );

  res.json({ type, from, to, ...summary, readings: orderedReadings });
});

module.exports = router;
