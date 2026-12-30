const VIETNAMESE_WEEKDAYS = [
  "Chủ Nhật",
  "Thứ Hai",
  "Thứ Ba",
  "Thứ Tư",
  "Thứ Năm",
  "Thứ Sáu",
  "Thứ Bảy",
] as const;

const SHORT_WEEKDAYS_MON_FIRST = [
  "T2",
  "T3",
  "T4",
  "T5",
  "T6",
  "T7",
  "CN",
] as const;

/**
 * Trả về khóa ngày theo múi giờ nội địa dạng YYYY-MM-DD.
 */
export function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split("-").map((v) => Number.parseInt(v, 10));
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const base = parseLocalDateKey(dateKey);
  base.setDate(base.getDate() + deltaDays);
  return toLocalDateKey(base);
}

export function formatTimeHHmm(isoString: string): string {
  const d = new Date(isoString);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function formatVietnameseFullDate(date: Date): string {
  const weekday = VIETNAMESE_WEEKDAYS[date.getDay()];
  const day = date.getDate();
  const month = date.getMonth() + 1;
  return `${weekday}, ${day} Thg ${month}`;
}

export function formatVietnameseMonthYear(date: Date): string {
  return `Thg ${date.getMonth() + 1}, ${date.getFullYear()}`;
}

export interface WeekDayDescriptor {
  dateKey: string;
  weekdayShort: string;
  dayNumber: number;
  isToday: boolean;
  isFuture: boolean;
}

/**
 * Sinh danh sách đúng 7 ngày (Thứ 2 -> Chủ Nhật) của tuần chứa `anchorDateKey`.
 * Không bao giờ lặp thứ, tự động bám ngày thực tế.
 */
export function getCalendarWeekDays(
  anchorDateKey: string,
  todayKey: string,
): WeekDayDescriptor[] {
  const anchor = parseLocalDateKey(anchorDateKey);
  // getDay(): 0 (CN) -> 6, chuyển về offset tính từ Thứ 2 (0..6)
  const mondayOffset = (anchor.getDay() + 6) % 7;
  const monday = new Date(anchor);
  monday.setDate(anchor.getDate() - mondayOffset);

  return SHORT_WEEKDAYS_MON_FIRST.map((weekdayShort, index) => {
    const current = new Date(monday);
    current.setDate(monday.getDate() + index);
    const dateKey = toLocalDateKey(current);
    return {
      dateKey,
      weekdayShort,
      dayNumber: current.getDate(),
      isToday: dateKey === todayKey,
      isFuture: dateKey > todayKey,
    };
  });
}

export function inferMealSlotByHour(
  hour: number,
): "breakfast" | "lunch" | "dinner" | "snack" {
  if (hour >= 5 && hour < 10) return "breakfast";
  if (hour >= 10 && hour < 14) return "lunch";
  if (hour >= 17 && hour < 22) return "dinner";
  return "snack";
}
