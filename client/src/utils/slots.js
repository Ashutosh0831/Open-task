export const SLOTS = [
  { id: 'morning', label: 'Morning (fasting)', color: '#257de0' },
  { id: 'after_breakfast', label: 'After breakfast', color: '#f47230' },
  { id: 'after_lunch', label: 'After lunch', color: '#00b894' },
  { id: 'after_dinner', label: 'After dinner', color: '#f2a600' },
];

export const slotLabel = (id) => SLOTS.find((slot) => slot.id === id)?.label;
