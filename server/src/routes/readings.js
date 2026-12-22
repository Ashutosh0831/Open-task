const express = require('express');
const { ObjectId } = require('mongodb');
const { getDb } = require('../db');
const ApiError = require('../utils/ApiError');
const validateReading = require('../utils/validateReading');
const { isValidDate, todayIn } = require('../utils/dates');
const { SLOTS, SLOT_ORDER } = require('../utils/slots');

const router = express.Router();

const MAX_PER_DAY = 4;
const MAX_PAGE_SIZE = 100;

const notFound = () => new ApiError(404, 'Reading not found.');

function duplicateSlot(slot) {
  const article = slot === 'morning' ? 'a' : 'an';
  return new ApiError(409, `You already have ${article} ${SLOTS[slot]} reading for this date.`, 'slot');
}

router.param('id', (req, res, next, id) => {
  if (!/^[0-9a-f]{24}$/i.test(id) || !ObjectId.isValid(id)) throw notFound();
  next();
});

// Checks the other readings on the same day. excludeId is the reading being edited.
async function checkDay(userId, { date, slot }, excludeId = null) {
  const filter = { user_id: new ObjectId(userId), date };
  if (excludeId) filter._id = { $ne: new ObjectId(excludeId) };
  const readings = await getDb()
    .collection('readings')
    .find(filter, { projection: { slot: 1 } })
    .toArray();
  if (readings.length >= MAX_PER_DAY) {
    throw new ApiError(409, `You can add only ${MAX_PER_DAY} readings per day.`, 'date');
  }
  if (readings.some((reading) => reading.slot === slot)) throw duplicateSlot(slot);
}

router.get('/', async (req, res) => {
  const page = Math.min(Math.max(parseInt(req.query.page, 10) || 1, 1), 1000000);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), MAX_PAGE_SIZE);
  const { date } = req.query;

  const filter = { user_id: new ObjectId(req.userId) };
  if (date !== undefined) {
    if (!isValidDate(date)) throw new ApiError(400, 'Please enter a valid date.', 'date');
    filter.date = date;
  }

  const collection = getDb().collection('readings');
  const [total, documents] = await Promise.all([
    collection.countDocuments(filter),
    collection
      .aggregate([
        { $match: filter },
        { $addFields: { slot_order: { $indexOfArray: [SLOT_ORDER, '$slot'] } } },
        { $sort: { date: -1, slot_order: 1 } },
        { $skip: (page - 1) * limit },
        { $limit: limit },
        { $project: { slot_order: 0 } },
      ])
      .toArray(),
  ]);
  const readings = documents.map(toReading);
  res.json({ readings, page, limit, total, totalPages: Math.ceil(total / limit) });
});

router.get('/:id', async (req, res) => {
  const reading = await getDb().collection('readings').findOne({
    _id: new ObjectId(req.params.id),
    user_id: new ObjectId(req.userId),
  });
  if (!reading) throw notFound();
  res.json({ reading: toReading(reading) });
});

router.post('/', async (req, res) => {
  const reading = validateReading(req.body, todayIn(req.get('X-Timezone')));
  await checkDay(req.userId, reading);
  const document = { ...reading, user_id: new ObjectId(req.userId), updated_at: new Date() };
  try {
    const { insertedId } = await getDb().collection('readings').insertOne(document);
    res.status(201).json({ reading: toReading({ ...document, _id: insertedId }) });
  } catch (err) {
    if (err.code === 11000) throw duplicateSlot(reading.slot);
    throw err;
  }
});

router.put('/:id', async (req, res) => {
  const _id = new ObjectId(req.params.id);
  const filter = { _id, user_id: new ObjectId(req.userId) };
  const collection = getDb().collection('readings');
  const existing = await collection.findOne(filter, { projection: { _id: 1 } });
  if (!existing) throw notFound();

  const reading = validateReading(req.body, todayIn(req.get('X-Timezone')));
  await checkDay(req.userId, reading, req.params.id);
  const document = { ...reading, updated_at: new Date() };
  try {
    await collection.updateOne(filter, { $set: document });
  } catch (err) {
    if (err.code === 11000) throw duplicateSlot(reading.slot);
    throw err;
  }
  res.json({ reading: toReading({ ...existing, ...document }) });
});

router.delete('/:id', async (req, res) => {
  const result = await getDb().collection('readings').deleteOne({
    _id: new ObjectId(req.params.id),
    user_id: new ObjectId(req.userId),
  });
  if (result.deletedCount === 0) throw notFound();
  res.status(204).end();
});

function toReading(document) {
  return {
    id: document._id.toString(),
    date: document.date,
    slot: document.slot,
    value: document.value,
  };
}

module.exports = router;
