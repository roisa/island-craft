// A time of day the way Baby Mo says it ("4 in the afternoon", "jam 4 sore"), so a line with a fixed time
// (the big races) can have his recorded voice: "16:00" would be read by the device.
export function hourWords(h: number): [string, string] {
  const n = h % 12 || 12;
  const id = h < 11 ? 'pagi' : h < 15 ? 'siang' : h < 18 ? 'sore' : 'malam';
  const en = h < 12 ? 'in the morning' : h < 18 ? 'in the afternoon' : 'in the evening';
  return [`jam ${n} ${id}`, h === 12 ? '12 noon' : `${n} ${en}`];
}
