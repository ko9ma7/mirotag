export const MAPS = Object.freeze({
  small: Object.freeze({ id: "small", name: "소형", cols: 21, rows: 21, capacity: 2, taggers: 1, duration: 100, mapUses: 2 }),
  medium: Object.freeze({ id: "medium", name: "중형", cols: 31, rows: 31, capacity: 4, taggers: 1, duration: 140, mapUses: 3 }),
  large: Object.freeze({ id: "large", name: "대형", cols: 43, rows: 43, capacity: 8, taggers: 2, duration: 200, mapUses: 4 }),
  huge: Object.freeze({ id: "huge", name: "초대형", cols: 55, rows: 55, capacity: 12, taggers: 3, duration: 260, mapUses: 5 }),
});

export function rolePlan(map, humanCount) {
  const humans = Math.max(1, Math.min(map.capacity, humanCount));
  const humanTaggers = Math.min(map.taggers, Math.max(1, Math.floor(humans / 4)));
  return Object.freeze({
    humans,
    ai: map.capacity - humans,
    humanTaggers,
    aiTaggers: map.taggers - humanTaggers,
    runners: map.capacity - map.taggers,
  });
}
