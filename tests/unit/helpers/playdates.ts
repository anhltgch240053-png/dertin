/**
 * Giờ (tính từ bây giờ) dùng để tạo lịch hẹn trong test.
 * Lịch mẫu sắp tới (src/mocks/playdates/data.ts) đều nằm trong khoảng 6 ngày tới, nên 10 ngày
 * không bao giờ trùng giờ, dù test chạy lúc nào trong ngày (trước đây 30 giờ bị trùng lúc 17–18h UTC).
 */
export const PLAYDATE_TEST_OFFSET_HOURS = 10 * 24;
