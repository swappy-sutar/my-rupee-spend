export const TRIP_PURPOSES = Object.freeze([
  { value: 'leisure', label: 'Leisure / Vacation' },
  { value: 'work', label: 'Work / Business' },
  { value: 'family', label: 'Family Visit' },
  { value: 'pilgrimage', label: 'Pilgrimage' },
  { value: 'adventure', label: 'Adventure / Road Trip' },
  { value: 'other', label: 'Other' },
]);

export const TRANSPORT_TYPES = Object.freeze([
  { value: 'car', label: 'Car' },
  { value: 'bike', label: 'Bike' },
  { value: 'train', label: 'Train' },
  { value: 'flight', label: 'Flight' },
  { value: 'bus', label: 'Bus' },
  { value: 'cab', label: 'Cab' },
  { value: 'other', label: 'Other' },
]);

export const TRIP_STATUSES = Object.freeze([
  { value: 'planned', label: 'Planned' },
  { value: 'ongoing', label: 'Ongoing' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
]);

export const TRIP_ACTIVITY_TYPES = Object.freeze([
  { value: 'visited_place', label: 'Visited Place', color: '#8B5CF6' },
  { value: 'food_stop', label: 'Food Stop', color: '#F97316' },
  { value: 'petrol_stop', label: 'Petrol Stop', color: '#EA580C' },
  { value: 'hotel_stay', label: 'Hotel Stay', color: '#6366F1' },
  { value: 'shopping', label: 'Shopping', color: '#EC4899' },
  { value: 'other', label: 'Other Activity', color: '#64748B' },
]);

export const ACTIVITY_TYPE_MAP = Object.freeze(
  Object.fromEntries(TRIP_ACTIVITY_TYPES.map((a) => [a.value, a]))
);
