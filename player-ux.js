'use strict';
// Pha 1 & 2 · Trải nghiệm người chơi: dịch mã lỗi, đổi CE$ <-> cent, đếm ngược trực tiếp,
// checklist tân thủ 5 bước, tóm tắt hoạt động đang chạy và lập kế hoạch tải RPC tối ưu.
window.CEPlayerUX = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ONBOARD_KEY = 'ce.onboarding.hidden';

  const errorMap = {
    AUTH_REQUIRED: { text: 'Phiên đăng nhập chưa hợp lệ hoặc email chưa xác minh. Hãy đăng nhập lại.' },
    JOIN_FIRST: { text: 'Hãy tạo nhân vật trước khi thực hiện thao tác này.' },
    MAINTENANCE: { text: 'Hệ thống đang tạm bảo trì. Vui lòng thử lại sau ít phút.' },
    RATE_LIMIT: { text: 'Bạn thao tác hơi nhanh (tối đa 30 lượt/phút). Hãy chờ vài giây rồi thử lại.' },
    REQUEST_CONFLICT: { text: 'Mã giao dịch bị trùng với dữ liệu khác. Hãy tải lại trạng thái rồi thử lại.' },
    INVALID_REQUEST: { text: 'Yêu cầu gửi lên máy chủ không hợp lệ.' },
    INVALID_TRANSFER: { text: 'Số tiền hoặc ví giao dịch không hợp lệ.' },
    INVALID_NAME: { text: 'Tên cần dài từ 2 đến 40 ký tự.' },
    INVALID_QUANTITY: { text: 'Số lượng không hợp lệ.' },
    INVALID_CHOICE: { text: 'Lựa chọn không hợp lệ.' },
    INVALID_ANSWERS: { text: 'Hãy chọn đủ đáp án cho cả 5 câu hỏi trước khi nộp bài.' },
    INVALID_CITY: { text: 'Địa phương không hợp lệ hoặc bạn đang cư trú tại đây rồi.', actionTab: 'world', actionLabel: 'Mở Bản đồ' },
    INVALID_PROJECT: { text: 'Công trình bình chọn không hợp lệ.' },
    INVALID_TRACK: { text: 'Chuyên ngành không hợp lệ.' },
    INVALID_SCENARIO: { text: 'Kịch bản không còn khả dụng.' },
    INVALID_TARGET: { text: 'Người nhận không hợp lệ hoặc không tồn tại.' },
    INVALID_REWARD: { text: 'Mức thưởng không hợp lệ.' },
    INVALID_LEGACY_PROFILE: { text: 'Tệp hồ sơ cũ không đúng định dạng hoặc vượt quá dung lượng cho phép.' },
    INSUFFICIENT_FUNDS: { text: 'Số dư CE$ hiện chưa đủ cho giao dịch này.', actionTab: 'economy', actionLabel: 'Kiếm thu nhập / Ngân hàng' },
    INSUFFICIENT_STOCK: { text: 'Túi đồ hoặc kho chưa đủ hàng (suất ăn, vật liệu hoặc nguyên liệu).', actionTab: 'trade', actionLabel: 'Mua hàng ngay' },
    INSUFFICIENT_HOLDINGS: { text: 'Bạn không sở hữu đủ số lượng mã đầu tư để bán.', actionTab: 'global', actionLabel: 'Xem danh mục' },
    WALLET_NOT_FOUND: { text: 'Không tìm thấy ví đích trên máy chủ.' },
    CREDIT_LIMIT: { text: 'Bạn đã chạm hạn mức vay tối đa (CE$ 1.500).' },
    DEBT_LIMIT: { text: 'Số tiền trả nợ lớn hơn khoản nợ hiện tại.' },
    COMPANY_LIMIT: { text: 'Mỗi nhân vật chỉ được lập tối đa 3 doanh nghiệp.' },
    NOT_OWNER: { text: 'Bạn không phải chủ sở hữu của mục này.' },
    JOB_UNAVAILABLE: { text: 'Công việc này không còn tuyển dụng hoặc thuộc công ty của chính bạn.' },
    SHIFT_ACTIVE: { text: 'Bạn đang có ca làm việc chưa hoàn tất. Hãy nhận lương sau khi hết giờ.', actionTab: 'economy', actionLabel: 'Xem ca làm' },
    SHIFT_UNAVAILABLE: { text: 'Ca làm việc không tồn tại hoặc đã nhận lương.' },
    NO_CONTRACT: { text: 'Bạn chưa ký hợp đồng làm việc với doanh nghiệp nào.', actionTab: 'economy', actionLabel: 'Tìm việc làm' },
    TOO_EARLY: { text: 'Chưa đến thời điểm nhận thưởng hoặc thành phẩm. Hãy chờ đồng hồ đếm xong.' },
    UNKNOWN_RAW: { text: 'Nguyên liệu không hợp lệ.' },
    NO_RECIPE: { text: 'Ngành này chưa có công thức sản xuất.' },
    CAPACITY_LIMIT: { text: 'Doanh nghiệp chỉ chạy tối đa 3 mẻ sản xuất cùng lúc.' },
    BATCH_UNAVAILABLE: { text: 'Mẻ sản xuất không tồn tại hoặc đã nhận.' },
    PRICE_BAND: { text: 'Giá bán phải nằm trong khoảng 50% đến 200% giá tham chiếu của thị trường.' },
    PRICE_CHANGED: { text: 'Giá thị trường vừa cập nhật. Hãy làm mới để xem giá mới nhất.' },
    SHIPPING_CHANGED: { text: 'Phí vận chuyển vừa thay đổi. Hãy tải lại trang để cập nhật phí mới.' },
    LISTING_LIMIT: { text: 'Mỗi doanh nghiệp chỉ được niêm yết tối đa 20 đơn mở cùng lúc.' },
    LISTING_UNAVAILABLE: { text: 'Đơn hàng đã được mua hết hoặc đã hủy.' },
    SELF_TRADE: { text: 'Bạn không thể tự mua hàng từ doanh nghiệp của chính mình.' },
    USE_INTERCITY_TRADE: { text: 'Đơn hàng này ở địa phương khác. Hãy mua qua mục Giao thương liên tỉnh.', actionTab: 'trade', actionLabel: 'Mở Giao thương' },
    SAME_CITY_USE_MARKET: { text: 'Đơn hàng đang ở cùng địa phương. Hãy mua trực tiếp tại Chợ địa phương (không tốn phí vận chuyển).', actionTab: 'economy', actionLabel: 'Mở Chợ' },
    MARKET_INVENTORY: { text: 'Thị trường hiện không đủ số lượng cổ phiếu/tài sản còn bán.' },
    MARKET_LIQUIDITY: { text: 'Quỹ thanh khoản thị trường tạm chưa đủ chi trả lệnh bán lớn này.' },
    STORE_EMPTY: { text: 'Cửa hàng NPC tạm hết mặt hàng này. Hãy chờ đợt bổ sung hoặc xem Chợ người chơi.', actionTab: 'economy', actionLabel: 'Mở Chợ' },
    ALREADY_RESTING: { text: 'Nhân vật đang nghỉ ngơi nên tạm khóa lao động và sinh hoạt cho đến khi hết giờ.', actionTab: 'life', actionLabel: 'Xem thời gian nghỉ' },
    ACTIVITY_ACTIVE: { text: 'Bạn đang có ca làm, ca công ích hoặc đang nghỉ ngơi nên chưa thể bắt đầu hoạt động mới.', actionTab: 'dashboard', actionLabel: 'Xem việc đang chạy' },
    ACTIVITY_COOLDOWN: { text: 'Hoạt động miễn phí cần giãn cách 10 phút giữa hai lượt.' },
    UNKNOWN_ACTIVITY: { text: 'Hoạt động sinh hoạt không hợp lệ.' },
    EVENT_UNAVAILABLE: { text: 'Sự kiện trong ngày chưa mở hoặc bạn đã chọn phương án rồi.' },
    EXAM_ACTIVE: { text: 'Bạn đang có một bài thi chưa nộp. Hãy hoàn tất trước khi thi bài khác.', actionTab: 'academy', actionLabel: 'Về bài thi' },
    EXAM_COOLDOWN: { text: 'Cần chờ 5 phút giữa hai lần bắt đầu bài thi chứng chỉ.' },
    EXAM_UNAVAILABLE: { text: 'Bài thi đã hết hạn hoặc đã được chấm điểm.' },
    LEVEL_NOT_RELEASED: { text: 'Cấp chứng chỉ tiếp theo của ngành này chưa có đủ bộ câu hỏi.' },
    MAX_LEVEL: { text: 'Bạn đã đạt cấp chứng chỉ tối đa (cấp 10) ở chuyên ngành này!' },
    QUIZ_ACTIVE: { text: 'Bạn đang có bài luyện thi 5 câu chưa nộp.', actionTab: 'library', actionLabel: 'Về bài luyện' },
    QUIZ_COOLDOWN: { text: 'Cần chờ 2 phút giữa hai lượt luyện thi.' },
    QUIZ_UNAVAILABLE: { text: 'Bài luyện thi đã hết hạn hoặc đã nộp.' },
    PACK_NOT_READY: { text: 'Ngân hàng câu hỏi của chuyên ngành này chưa đủ 5 câu.' },
    SCENARIO_ALREADY_PLAYED: { text: 'Bạn đã tham gia kịch bản Cánh bướm này rồi.' },
    VOTED_THIS_CYCLE: { text: 'Bạn đã bỏ phiếu trong chu kỳ này nên không thể chuyển cư trú cho tới hết chu kỳ.' },
    CITY_WORK_ACTIVE: { text: 'Bạn đang có ca việc làm công ích chưa nhận lương.', actionTab: 'city', actionLabel: 'Mở Hội đồng & Công ích' },
    MOVE_COOLDOWN: { text: 'Bạn cần chờ đủ 8 giờ giữa hai lần chuyển nơi cư trú.' },
    PROJECT_MAX_LEVEL: { text: 'Công trình này đã đạt cấp tối đa (5/5).' },
    BUILDING_UNAVAILABLE: { text: 'Công trình này chưa được xây dựng tại địa phương của bạn.', actionTab: 'city', actionLabel: 'Bỏ phiếu xây dựng' },
    WORK_NOT_READY: { text: 'Ca việc làm công ích chưa hoàn thành hoặc đã nhận lương.' },
    LEGACY_ALREADY_ARCHIVED: { text: 'Tài khoản này đã sao lưu hồ sơ phiên bản cũ trước đó.' },
    REGION_NOT_RESIDENT: { text: 'Bạn chỉ có thể mua từ xưởng địa phương tại chính nơi đang cư trú.', actionTab: 'world', actionLabel: 'Về nơi cư trú' },
    REGION_UNAVAILABLE: { text: 'Xưởng địa phương hiện chưa khả dụng.' },
    UNKNOWN_HOME: { text: 'Mẫu nhà không tồn tại.' },
    UPGRADE_ONLY: { text: 'Chỉ có thể nâng cấp lên hạng nhà cao hơn hạng hiện tại.' },
    UNKNOWN_ITEM: { text: 'Món nội thất không tồn tại.' },
    ALREADY_INSTALLED: { text: 'Bạn đã lắp đặt món nội thất này trong nhà rồi.' },
    NO_SPACE: { text: 'Nhà hiện tại đã kín vị trí lắp đồ. Hãy nâng cấp nhà để có thêm chỗ.', actionTab: 'home', actionLabel: 'Nâng cấp nhà' },
    HOME_COOLDOWN: { text: 'Hoạt động sinh hoạt tại nhà cần chờ 20 phút giữa hai lượt.' },
    HOME_REQUIRED: { text: 'Bạn cần nâng cấp từ Studio lên ít nhất Căn hộ (Flat) để kết hôn.', actionTab: 'home', actionLabel: 'Nâng cấp nhà' },
    HOUSE_REQUIRED: { text: 'Bạn cần nâng cấp nhà có đủ sức chứa để thêm thành viên gia đình.', actionTab: 'home', actionLabel: 'Nâng cấp nhà' },
    FAMILY_REQUIRED: { text: 'Hoạt động này dành cho nhân vật đã kết hôn với NPC.', actionTab: 'family', actionLabel: 'Mở Gia đình' },
    TV_REQUIRED: { text: 'Hãy lắp đặt Tivi trong Nhà ở 3D để xem phim cùng gia đình.', actionTab: 'home', actionLabel: 'Lắp nội thất' },
    ROUTINE_DONE: { text: 'Bạn đã hoàn thành hoạt động sinh hoạt này trong ngày game hôm nay.' },
    UNKNOWN_HOME_ROUTINE: { text: 'Hoạt động sinh hoạt nhà không hợp lệ.' },
    FURNITURE_NOT_OWNED: { text: 'Bạn chưa sở hữu món nội thất này.' },
    FLOOR_UNAVAILABLE: { text: 'Mẫu nhà hiện tại chưa có tầng này.' },
    ENTRY_BLOCKED: { text: 'Không thể đặt đồ chặn ngay lối vào phòng.' },
    VISIT_TOMORROW: { text: 'Bạn đã thăm hỏi cư dân này trong ngày game hôm nay. Hãy quay lại vào ngày game tiếp theo.' },
    RELATION_REQUIRED: { text: 'Mức độ thân thiết với cư dân này chưa đủ (cần thăm hỏi thêm).', actionTab: 'society', actionLabel: 'Thăm hỏi cư dân' },
    ALREADY_PARTNERED: { text: 'Nhân vật của bạn đã kết hôn rồi.' },
    FAMILY_LIMIT: { text: 'Gia đình đã đạt số thành viên tối đa theo sức chứa của ngôi nhà hiện tại.', actionTab: 'home', actionLabel: 'Nâng cấp nhà' },
    FAMILY_DAY_UNAVAILABLE: { text: 'Bạn đã tổ chức Ngày gia đình trong ngày game hôm nay hoặc chưa có bạn đời.' },
    FRIEND_LIMIT: { text: 'Danh sách bạn bè đã đạt giới hạn tối đa (50).' },
    NO_REQUEST: { text: 'Lời mời kết bạn không còn tồn tại.' },
    NO_RELATION: { text: 'Không tìm thấy quan hệ bạn bè tương ứng.' },
    NPC_UNAVAILABLE: { text: 'Cư dân NPC không tồn tại.' },
    NPC_OTHER_CITY: { text: 'Cư dân này đang sống ở địa phương khác.', actionTab: 'world', actionLabel: 'Mở Bản đồ' },
    CERTIFICATE_REQUIRED: { text: 'Cần có chứng chỉ Học viện từ cấp 1 trở lên cho ngành này.', actionTab: 'academy', actionLabel: 'Thi chứng chỉ' },
    SERVICE_UNAVAILABLE: { text: 'Dịch vụ này đang tạm dừng hoặc thuộc chính tài khoản của bạn.' },
    ORDER_LIMIT: { text: 'Đã chạm giới hạn số đơn dịch vụ đang xử lý cùng lúc.' },
    DELIVERY_UNAVAILABLE: { text: 'Chưa đến giờ bàn giao hoặc đơn dịch vụ đã quá hạn.' },
    SETTLEMENT_UNAVAILABLE: { text: 'Đơn dịch vụ chưa sẵn sàng thanh toán.' },
    REFUND_UNAVAILABLE: { text: 'Đơn dịch vụ chưa đủ điều kiện hoàn tiền.' },
    FEATURE_UNAVAILABLE: { text: 'Tính năng hoặc thao tác này chưa khả dụng trên máy chủ.' },
    UNKNOWN_CITY_ACTION: { text: 'Thao tác đô thị không được hỗ trợ.' },
    UNKNOWN_GLOBAL_ACTION: { text: 'Thao tác kinh tế toàn cầu không được hỗ trợ.' },
    UNKNOWN_SOCIAL_ACTION: { text: 'Thao tác xã hội không được hỗ trợ.' },
    UNKNOWN_SOCIETY_ACTION: { text: 'Thao tác cộng đồng không được hỗ trợ.' },
    DAILY_BAD_REQUEST: { text: 'Dữ liệu thử thách hằng ngày không hợp lệ.' },
    DAILY_DAY_CHANGED: { text: 'Đã sang ngày thử thách mới. Hãy tải lại bàn chơi hôm nay.' },
    DAILY_MINE_START: { text: 'Ô mở đầu Dò mìn không hợp lệ.' },
    DAILY_SUDOKU_FULL: { text: 'Hãy điền kín đủ 81 ô trước khi gửi lời giải Sudoku.' },
    DAILY_SUDOKU_WRONG: { text: 'Lời giải Sudoku còn ô chưa khớp quy tắc hàng, cột hoặc khối 3×3.' },
    CARO_QUEUE_BAD_REQUEST: { text: 'Yêu cầu ghép bàn Caro không hợp lệ.' },
    CARO_QUEUE_RATE_LIMIT: { text: 'Bạn thao tác ghép bàn quá nhanh. Hãy chờ vài giây.' },
    ROOM_BAD_REQUEST: { text: 'Yêu cầu quản lý bàn trực tuyến không hợp lệ.' },
    ROOM_CHANGED: { text: 'Trạng thái bàn chơi vừa thay đổi. Hãy cập nhật lại danh sách bàn.' },
    ROOM_UNAVAILABLE: { text: 'Bàn chơi không còn tồn tại hoặc bạn không còn quyền thao tác.' },
    NOT_RESTING: { text: 'Nhân vật hiện không ở trạng thái nghỉ ngơi nên không cần thức dậy sớm.' },
    MILESTONE_UNAVAILABLE: { text: 'Mốc thưởng Hộ chiếu Trống Đồng không hợp lệ.' },
    MILESTONE_NOT_REACHED: { text: 'Bạn chưa hoàn thành đủ số tỉnh thành để nhận mốc thưởng Hộ chiếu này.', actionTab: 'world', actionLabel: 'Khám phá bản đồ' },
    MILESTONE_ALREADY_CLAIMED: { text: 'Bạn đã nhận thưởng mốc Hộ chiếu này trước đó rồi.' }
  };

  function translateError(raw) {
    const msg = String(raw || '').trim();
    if (!msg) return { text: 'Đã xảy ra lỗi không xác định.' };
    if (Object.hasOwn(errorMap, msg)) return { ...errorMap[msg], code: msg };
    const paramMatch = msg.match(/^(INVALID_NUMBER|OUT_OF_RANGE):\s*(.+)$/);
    if (paramMatch) {
      const fieldNames = { amount: 'Số tiền', qty: 'Số lượng', price: 'Giá', capital: 'Vốn', wage: 'Lương', hours: 'Số giờ', batches: 'Số mẻ', shipping: 'Phí vận chuyển' };
      const field = fieldNames[paramMatch[2]] || paramMatch[2];
      return {
        code: paramMatch[1],
        text: paramMatch[1] === 'INVALID_NUMBER'
          ? field + ' cần là số hợp lệ.'
          : field + ' vượt ngoài giới hạn cho phép.'
      };
    }
    for (const [code, entry] of Object.entries(errorMap)) {
      if (msg.includes(code)) return { ...entry, code };
    }
    return { text: msg };
  }

  function toCents(value) {
    const cleaned = String(value ?? '').trim().replace(',', '.');
    if (!cleaned) return NaN;
    const n = Number(cleaned);
    if (!Number.isFinite(n)) return NaN;
    return Math.round(n * 100);
  }

  function formatCeInput(cents) {
    const n = Number(cents || 0) / 100;
    return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2)));
  }

  function formatRemaining(ms) {
    const sec = Math.max(0, Math.ceil(ms / 1000));
    if (sec <= 0) return '';
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    const pad = v => String(v).padStart(2, '0');
    if (h > 0) return h + 'g ' + pad(m) + 'p ' + pad(s) + 's';
    if (m > 0) return m + 'p ' + pad(s) + 's';
    return s + 's';
  }

  function countdownTag(iso, doneText = 'Đã sẵn sàng', prefix = 'Còn ', offsetMs = 0) {
    const target = Date.parse(iso);
    if (!Number.isFinite(target)) return '';
    const left = target - (Date.now() + offsetMs);
    const label = left > 0 ? prefix + formatRemaining(left) : doneText;
    return '<time class="ce-countdown" data-countdown-until="' + esc(iso) + '" data-countdown-done="' + esc(doneText) +
      '" data-countdown-prefix="' + esc(prefix) + '"' + (left <= 0 ? ' data-ready="true"' : '') + '>' + esc(label) + '</time>';
  }

  function tickCountdowns(root, offsetMs = 0, onReady = null) {
    if (!root) return;
    const now = Date.now() + offsetMs;
    for (const el of root.querySelectorAll('[data-countdown-until]')) {
      const iso = el.dataset.countdownUntil;
      const target = Date.parse(iso);
      if (!Number.isFinite(target)) continue;
      const left = target - now;
      if (left > 0) {
        el.textContent = (el.dataset.countdownPrefix ?? 'Còn ') + formatRemaining(left);
        el.removeAttribute('data-ready');
      } else {
        const wasReady = el.dataset.ready === 'true';
        el.textContent = el.dataset.countdownDone || 'Đã sẵn sàng';
        el.dataset.ready = 'true';
        if (!wasReady && onReady) onReady(iso);
      }
    }
  }

  function isOnboardingHidden() {
    try { return localStorage.getItem(ONBOARD_KEY) === '1'; } catch { return false; }
  }
  function setOnboardingHidden(hidden) {
    try { hidden ? localStorage.setItem(ONBOARD_KEY, '1') : localStorage.removeItem(ONBOARD_KEY); } catch {}
  }

  function onboardingSteps({ state, base, city, cityLife, home34, career36 }) {
    const prog = Object.values(cityLife?.progress ?? {});
    const startedQuest = prog.some(p => Number(p?.step) >= 1) || Number(cityLife?.step) >= 1;
    const finishedQuest = prog.some(p => Number(p?.step) === 3) || Number(cityLife?.step) === 3;
    const hasCert = (state?.skills?.length || 0) >= 1;
    const earned = (base?.companies?.length || 0) >= 1 || Boolean(base?.contract) || Boolean(city?.worked_today) || (career36?.completed?.length || 0) >= 1;
    const exploredHome = (home34?.routines?.length || 0) >= 1 || (state?.installed?.length || 0) >= 1 || (state?.home && state.home !== 'studio');
    return [
      { id: 'quest1', done: startedQuest, label: 'Nhận chặng đầu tiên của nhiệm vụ địa phương', tab: 'citylife', cta: 'Mở nhiệm vụ' },
      { id: 'cert1', done: hasCert, label: 'Đạt chứng chỉ Học viện cấp 1 đầu tiên', tab: 'academy', cta: 'Thi cấp 1' },
      { id: 'income', done: earned, label: 'Kiếm thu nhập (công ích, việc chuyên môn hoặc lập xưởng)', tab: 'economy', cta: 'Kinh doanh' },
      { id: 'home', done: exploredHome, label: 'Trải nghiệm Nhà ở 3D (sinh hoạt hoặc lắp nội thất)', tab: 'home', cta: 'Vào Nhà 3D' },
      { id: 'quest3', done: finishedQuest, label: 'Hoàn thành trọn vẹn 1 tỉnh trên Bản đồ 34 địa phương', tab: 'world', cta: 'Mở Bản đồ' }
    ];
  }

  function onboardingCard(ctx) {
    const steps = onboardingSteps(ctx);
    const doneCount = steps.filter(s => s.done).length;
    if (doneCount === steps.length || isOnboardingHidden()) return '';
    return '<article class="ce320-panel ce-onboarding" aria-label="Lộ trình khởi đầu">' +
      '<div class="section-head"><div><small class="ce-eyebrow">HƯỚNG DẪN TÂN THỦ</small><h2>Bắt đầu trong 5 bước (' + doneCount + '/' + steps.length + ')</h2></div>' +
      '<button type="button" class="ce-ghost-btn" data-onboarding-dismiss>Ẩn gợi ý</button></div>' +
      '<progress max="' + steps.length + '" value="' + doneCount + '" aria-label="Tiến độ tân thủ"></progress>' +
      '<ol class="ce-checklist">' + steps.map(step =>
        '<li class="' + (step.done ? 'done' : '') + '"><span class="ce-check-mark" aria-hidden="true">' + (step.done ? '✓' : '○') + '</span>' +
        '<span>' + esc(step.label) + '</span>' +
        (step.done ? '<small>Đã xong</small>' : '<button type="button" data-tab="' + step.tab + '">' + esc(step.cta) + '</button>') +
        '</li>'
      ).join('') + '</ol></article>';
  }

  function todayStrip({ state, base, city, offsetMs = 0 }) {
    const now = Date.now() + offsetMs;
    const chips = [];
    if (base?.life?.resting_until && Date.parse(base.life.resting_until) > now) {
      chips.push({ tone: 'violet', label: 'Đang nghỉ ngơi', time: countdownTag(base.life.resting_until, 'Đã thức dậy', 'Còn ', offsetMs), tab: 'life', cta: 'Xem' });
    }
    if (base?.shift?.ends) {
      const ready = Date.parse(base.shift.ends) <= now;
      chips.push({ tone: ready ? 'jade' : 'signal', label: 'Ca làm việc', time: countdownTag(base.shift.ends, 'Sẵn sàng nhận lương', 'Còn ', offsetMs), tab: 'economy', cta: ready ? 'Nhận lương' : 'Xem ca' });
    }
    if (city?.work?.ready) {
      const ready = Date.parse(city.work.ready) <= now;
      chips.push({ tone: ready ? 'jade' : 'signal', label: 'Việc công ích', time: countdownTag(city.work.ready, 'Sẵn sàng nhận lương', 'Còn ', offsetMs), tab: 'city', cta: ready ? 'Nhận lương' : 'Xem' });
    }
    const activeBatches = (base?.batches || []).filter(b => !b.done);
    if (activeBatches.length) {
      const soonest = activeBatches.slice().sort((a, b) => Date.parse(a.ends) - Date.parse(b.ends))[0];
      const ready = Date.parse(soonest.ends) <= now;
      chips.push({ tone: ready ? 'jade' : 'bronze', label: activeBatches.length + ' mẻ sản xuất', time: countdownTag(soonest.ends, 'Sẵn sàng thu kho', 'Còn ', offsetMs), tab: 'economy', cta: ready ? 'Nhận hàng' : 'Xưởng' });
    }
    const life = base?.life;
    if (life) {
      if (Number(life.hunger) < 35) chips.push({ tone: 'coral', label: 'Sắp đói (' + Math.round(life.hunger) + '%)', time: 'Cần ăn suất ăn', tab: 'life', cta: 'Ăn ngay' });
      if (Number(life.energy) < 30 && !(life.resting_until && Date.parse(life.resting_until) > now)) chips.push({ tone: 'coral', label: 'Năng lượng thấp (' + Math.round(life.energy) + '%)', time: 'Nên nghỉ ngơi', tab: 'home', cta: 'Về nhà' });
      if (Number(life.hygiene) < 30) chips.push({ tone: 'coral', label: 'Vệ sinh thấp (' + Math.round(life.hygiene) + '%)', time: 'Dọn dẹp / vệ sinh', tab: 'home', cta: 'Dọn nhà' });
    }
    if (!chips.length) return '';
    return '<section class="ce-today-strip" aria-label="Hoạt động đang chạy và cảnh báo">' + chips.map(c =>
      '<div class="ce-today-chip" data-tone="' + c.tone + '"><div><b>' + esc(c.label) + '</b><span>' + c.time + '</span></div>' +
      '<button type="button" data-tab="' + c.tab + '">' + esc(c.cta) + '</button></div>'
    ).join('') + '</section>';
  }

  // Incremental RPC planner: fetch only affected state slices after each player action instead of all RPCs.
  const actionSlices = {
    city_life_quest: ['ce39_city_life_state', 'ce40_phase3_state', 'ce23_state', 'ce27_state'],
    passport_claim: ['ce40_phase3_state', 'ce23_state'],
    eat: ['ce23_state'],
    rest: ['ce23_state'],
    nap: ['ce23_state'],
    wake: ['ce23_state'],
    life_refresh: ['ce23_state'],
    free_activity: ['ce23_state'],
    event_open: ['ce23_state'],
    event_choose: ['ce23_state'],
    city_order: ['ce23_state', 'ce25_state'],
    sl_home_use: ['ce34_home_state', 'ce23_state'],
    sl_home_routine: ['ce34_home_state', 'ce23_state'],
    sl_home_position: ['ce34_home_state'],
    sl_home_position_reset: ['ce34_home_state'],
    sl_home_activity: ['ce23_state', 'ce34_home_state'],
    sl_home_buy: ['ce24_social_state', 'ce23_state', 'ce34_home_state'],
    sl_install: ['ce24_social_state', 'ce23_state', 'ce34_home_state'],
    sl_visit: ['ce24_social_state', 'ce23_state', 'ce27_state'],
    sl_marry: ['ce24_social_state', 'ce23_state', 'ce34_home_state'],
    sl_child: ['ce24_social_state', 'ce23_state', 'ce34_home_state'],
    sl_family_day: ['ce24_social_state', 'ce23_state'],
    sl_friend_request: ['ce24_social_state'],
    sl_friend_accept: ['ce24_social_state'],
    sl_friend_remove: ['ce24_social_state'],
    sl_service_list: ['ce24_social_state'],
    sl_service_pause: ['ce24_social_state'],
    sl_order: ['ce24_social_state', 'ce23_state'],
    sl_deliver: ['ce24_social_state'],
    sl_settle: ['ce24_social_state', 'ce23_state'],
    sl_refund: ['ce24_social_state', 'ce23_state'],
    soc_mentor: ['ce27_state', 'ce23_state'],
    soc_quiz_start: ['ce27_state'],
    soc_quiz_submit: ['ce27_state', 'ce23_state'],
    soc_scenario: ['ce27_state', 'ce23_state'],
    exam_start: ['ce23_state'],
    exam_submit: ['ce23_state', 'ce36_career_state', 'ce40_phase3_state'],
    career_task: ['ce36_career_state', 'ce23_state'],
    deposit: ['ce23_state'],
    withdraw: ['ce23_state'],
    borrow: ['ce23_state'],
    repay: ['ce23_state'],
    create_company: ['ce23_state', 'ce28_state'],
    fund_company: ['ce23_state'],
    withdraw_company: ['ce23_state'],
    apply_job: ['ce23_state'],
    resign: ['ce23_state'],
    start_shift: ['ce23_state'],
    claim_shift: ['ce23_state'],
    buy_raw: ['ce23_state'],
    produce: ['ce23_state'],
    claim_batch: ['ce23_state'],
    list_goods: ['ce23_state', 'ce26_state'],
    cancel_listing: ['ce23_state', 'ce26_state'],
    buy_goods: ['ce23_state', 'ce26_state'],
    global_buy: ['ce26_state', 'ce23_state'],
    global_sell: ['ce26_state', 'ce23_state'],
    global_ship: ['ce26_state', 'ce23_state', 'ce25_state'],
    global_store_buy: ['ce26_state', 'ce23_state'],
    vn_buy: ['ce28_state', 'ce23_state'],
    city_move: ['ce24_social_state', 'ce25_state', 'ce27_state', 'ce28_state', 'ce39_city_life_state', 'ce40_phase3_state', 'ce23_state'],
    city_donate: ['ce25_state', 'ce28_state', 'ce23_state'],
    city_vote: ['ce25_state'],
    city_visit: ['ce25_state', 'ce23_state'],
    city_work_start: ['ce25_state'],
    city_work_claim: ['ce25_state', 'ce23_state'],
    city_import_legacy: ['ce25_state']
  };

  function rpcPlanForAction(actionName) {
    return Object.hasOwn(actionSlices, actionName) ? actionSlices[actionName].slice() : null;
  }

  function playerBuffs({ state, society, vietnam, phase3 }) {
    if (phase3?.buffs) return { ...phase3.buffs, live: true };
    const skills = new Map((state?.skills || []).map(s => [s.track, Number(s.level) || 0]));
    const code = vietnam?.city || 'hanoi';
    const adv = window.CERegions?.tradeAdvantage ? window.CERegions.tradeAdvantage(code) : { workshopBps: 11500, shipDiscountBps: 0, civicBonusBps: 0, careerBonusBps: 0 };
    const rep = Number(society?.reputation || 0);
    const repBonus = rep >= 50 ? 10 : rep >= 25 ? 5 : 0;
    return {
      city: code,
      workshop_bps: adv.workshopBps,
      ship_discount_pct: Math.round((adv.shipDiscountBps || 0) / 100),
      manufacturing_speed_pct: Math.min(40, (skills.get('manufacturing') || 0) * 5),
      green_cost_pct: Math.min(32, (skills.get('green') || 0) * 4),
      finance_loan_pct: Math.min(40, (skills.get('finance') || 0) * 5),
      civic_bonus_pct: Math.round((adv.civicBonusBps || 0) / 100) + Math.min(20, ((skills.get('policy') || 0) + (skills.get('leadership') || 0)) * 2),
      career_bonus_pct: Math.round((adv.careerBonusBps || 0) / 100) + repBonus,
      reputation: rep,
      live: false
    };
  }

  function buffsCard(ctx) {
    const b = playerBuffs(ctx);
    const pills = [
      ['Sản xuất nhanh', '-' + b.manufacturing_speed_pct + '% thời gian mẻ', 'Chứng chỉ Sản xuất (5%/cấp)'],
      ['Tiết kiệm điện nước', '-' + b.green_cost_pct + '% phí xưởng', 'Chứng chỉ Kinh tế xanh (4%/cấp)'],
      ['Giảm phí vay vốn', '-' + b.finance_loan_pct + '% phí vay', 'Chứng chỉ Tài chính (5%/cấp)'],
      ['Thưởng công ích', '+' + b.civic_bonus_pct + '% lương ca', 'Chính sách/Lãnh đạo + Vùng miền'],
      ['Thưởng việc chuyên môn', '+' + b.career_bonus_pct + '% thu nhập', 'Uy tín (' + b.reputation + '/100) + Đô thị'],
      ['Ưu đãi vận chuyển cảng', '-' + b.ship_discount_pct + '% phí ship', 'Khi cư trú hoặc giao dịch với tỉnh cảng biển']
    ];
    return '<article class="ce-buffs-card"><div class="section-head"><div><small class="ce-eyebrow">HIỆU ỨNG THỰC TẾ · PHA 3</small><h2>Đặc quyền Chứng chỉ, Uy tín & Địa phương</h2></div>' +
      '<span class="ce-chip">' + (b.live ? 'Đang kích hoạt trên máy chủ' : 'Chờ áp dụng migration 30') + '</span></div>' +
      '<div class="ce-buff-grid">' + pills.map(([title, val, sub]) =>
        '<div class="ce-buff-item"><small>' + esc(title) + '</small><strong>' + esc(val) + '</strong><span>' + esc(sub) + '</span></div>'
      ).join('') + '</div></article>';
  }

  function chronoForecast({ base, globalEconomy, vietnam }) {
    const season = Number(base?.season) || 1;
    const seasonNames = ['Xuân', 'Hạ', 'Thu', 'Đông'];
    const cur = seasonNames[season - 1] || 'Xuân';
    const next = seasonNames[season % 4];
    const guides = {
      1: 'Mùa Xuân ổn định: thích hợp tích trữ nguyên liệu và nâng cấp chứng chỉ Học viện.',
      2: 'Mùa Hạ: trần chi tiêu Suất ăn của NPC giảm (CE$20) — hãy dịch chuyển sản xuất sang Nội thất hoặc Thiết bị.',
      3: 'Mùa Thu: nhu cầu 3 ngành cân bằng — cơ hội tốt ôm Nội thất chuẩn bị đón sóng Mùa Đông.',
      4: 'Mùa Đông: NPC chi mạnh tới CE$60/đơn Nội thất — thời điểm vàng cho xưởng Gỗ & giao thương liên tỉnh!'
    };
    const signals = (globalEconomy?.signals || []).map(s =>
      '<p class="ce-forecast-signal">⚡ <b>' + esc(s.signal) + '</b> · Dự kiến công bố sau ' + Number(s.days_until) + ' ngày game</p>'
    ).join('');
    const regions = vietnam?.regions || [];
    const cheapAgro = regions.filter(r => window.CERegions?.profile?.(r.code)?.terrain === 'delta').slice(0, 3).map(r => r.name).join(', ');
    const ports = regions.filter(r => window.CERegions?.profile?.(r.code)?.terrain === 'port').slice(0, 3).map(r => r.name).join(', ');
    return '<article class="ce-forecast-card"><div class="section-head"><div><small class="ce-eyebrow">CHRONO FORECAST · DỰ BÁO THỜI GIAN</small><h2>Chu kỳ Mùa ' + esc(cur) + ' → ' + esc(next) + '</h2></div>' +
      '<span class="ce-chip">Ngày ' + (Number(base?.game_day || 0) + 1) + '</span></div>' +
      '<p>' + esc(guides[season] || guides[1]) + '</p>' +
      (signals || '<p><small>Chưa có tín hiệu cánh bướm sắp mở trong 2 ngày game tới.</small></p>') +
      '<div class="ce-forecast-tips">' +
        (cheapAgro ? '<div><small>Nguồn xưởng nông sản ưu đãi (-15%)</small><b>' + esc(cheapAgro) + '…</b></div>' : '') +
        (ports ? '<div><small>Cửa ngõ cảng giảm 45% phí ship</small><b>' + esc(ports) + '…</b></div>' : '') +
      '</div></article>';
  }

  return {
    translateError,
    toCents,
    formatCeInput,
    formatRemaining,
    countdownTag,
    tickCountdowns,
    onboardingSteps,
    onboardingCard,
    isOnboardingHidden,
    setOnboardingHidden,
    todayStrip,
    rpcPlanForAction,
    playerBuffs,
    buffsCard,
    chronoForecast
  };
})();
