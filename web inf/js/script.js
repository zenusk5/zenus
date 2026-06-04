let currentCategory = 'social';
let searchQuery = '';

window.addEventListener('DOMContentLoaded', () => {
    
    // 1. TẮT MÀN HÌNH CHỜ (PRELOADER)
    const preloader = document.getElementById('app-preloader');
    if (preloader) {
        setTimeout(() => {
            preloader.classList.add('fade-out');
        }, 600);
    }

    // 2. KHÔI PHỤC DARK MODE TỪ LOCALSTORAGE
    const savedTheme = localStorage.getItem("theme");
    if (savedTheme === "dark") {
        document.body.classList.add("dark-mode");
    }

    // 3. TỰ ĐỘNG CẬP NHẬT LỜI CHÀO THEO THỜI GIAN THỰC
    setDynamicGreeting();

    // 4. ĐỌC DỮ LIỆU TƯƠNG TÁC LÊN MÀN HÌNH
    updateStatsDOM();
    
    // Kích hoạt hiển thị mặc định nhóm Mạng Xã Hội ngay khi mở ứng dụng
    filterCards();

    // 5. SỰ KIỆN GALLERY (XEM ẢNH & TỰ ĐỘNG ĐẾM LƯỢT CLICK)
    const gallery = document.querySelector('.gallery');
    if (gallery) {
        gallery.addEventListener('click', function(event) {
            const card = event.target.closest('.card');
            if (!card) return;
            const cardId = card.getAttribute('data-id');

            // Khi click vào ảnh: Phóng to ảnh và cộng điểm tương tác
            if (event.target.tagName === 'IMG') {
                const popup = document.getElementById('popup');
                const popupImg = document.getElementById('popupImg');
                
                if (popup && popupImg) {
                    popupImg.src = event.target.src;
                    popup.style.display = 'flex';
                }
                handleTrackClick(cardId);
            }
        });
    }

    // 6. ĐÓNG POPUP BẰNG PHÍM ESC
    window.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            closePopup();
        }
    });

    // 7. SỰ KIỆN TÌM KIẾM TỪ KHÓA REAL-TIME
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            searchQuery = this.value.toLowerCase().trim();
            filterCards(); 
        });
    }

    // 8. ĐIỀU HƯỚNG HIỆN/ẨN NÚT BACK TO TOP KHI CUỘN TRANG
    window.addEventListener('scroll', () => {
        const backToTopBtn = document.getElementById('back-to-top');
        if (backToTopBtn) {
            if (window.scrollY > 300) {
                backToTopBtn.style.display = 'flex';
            } else {
                backToTopBtn.style.display = 'none';
            }
        }
    });
});

/* ==========================================================================
   CÁC HÀM CHỨC NĂNG (GLOBAL FUNCTIONS)
   ========================================================================== */

// CHUYỂN ĐỔI QUA LẠI GIỮA TAB ĐĂNG NHẬP VÀ ĐĂNG KÝ
function switchAuthTab(type) {
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const tabs = document.querySelectorAll('.auth-tab-btn');
    
    tabs.forEach(tab => tab.classList.remove('active'));
    
    if (type === 'login') {
        tabs[0].classList.add('active');
        loginForm.style.display = 'block';
        registerForm.style.display = 'none';
    } else {
        tabs[1].classList.add('active');
        loginForm.style.display = 'none';
        registerForm.style.display = 'block';
    }
}

// XỬ LÝ ĐĂNG KÝ (Lưu thông tin không cần OTP)
function handleRegister(event) {
    event.preventDefault();
    const usernameEl = document.getElementById('reg-username');
    const passwordEl = document.getElementById('reg-password');
    
    if (!usernameEl || !passwordEl) return;
    
    const username = usernameEl.value.trim();
    const password = passwordEl.value;
    
    let accounts = JSON.parse(localStorage.getItem('zenus_accounts')) || {};
    
    if (username.toLowerCase() === 'admin' || accounts[username]) {
        showToast(`❌ Tên tài khoản "${username}" đã có người sử dụng!`);
        return;
    }
    
    // Lưu tài khoản mới vào bộ nhớ kèm số dư mặc định 100k trải nghiệm
    accounts[username] = { password: password, balance: '100.000đ' };
    localStorage.setItem('zenus_accounts', JSON.stringify(accounts));
    
    showToast(`🎉 Đăng ký thành công tài khoản: ${username}!`);
    document.getElementById('register-form').reset();
    
    switchAuthTab('login');
}

// XỬ LÝ ĐĂNG NHẬP (Kiểm tra đúng / sai tài khoản & Đồng bộ ví Sidebar)
function handleLogin(event) {
    event.preventDefault();
    const usernameEl = document.getElementById('login-username');
    const passwordEl = document.getElementById('login-password');
    const displayNameEl = document.getElementById('user-display-name');
    const balanceEl = document.getElementById('wallet-balance');
    
    if (!usernameEl || !passwordEl) return;
    
    const username = usernameEl.value.trim();
    const password = passwordEl.value;
    
    let accounts = JSON.parse(localStorage.getItem('zenus_accounts')) || {};
    
    // Tạo sẵn tài khoản admin mặc định nếu chưa có
    if (!accounts["admin"]) {
        accounts["admin"] = { password: "123456", balance: "9.999.999đ" };
    }
    
    const userAccount = accounts[username];
    
    // Tiến hành so khớp thông tin đăng nhập
    if (userAccount && userAccount.password === password) {
        showToast(`🚀 Đăng nhập thành công! Chào mừng ${username} quay trở lại.`);
        
        // Đồng bộ thông tin lên Ví ở thanh Sidebar
        if (displayNameEl && balanceEl) {
            displayNameEl.innerText = username;
            balanceEl.innerText = userAccount.balance;
        }
        document.getElementById('login-form').reset();
    } else {
        showToast(`❌ Sai tên tài khoản hoặc mật khẩu! Vui lòng thử lại.`);
    }
}

// ĐIỀU KHIỂN ĐÓNG/MỞ CỬA SỔ CHAT GÓC PHẢI
function toggleChatWindow() {
    const chatBadgeBtn = document.getElementById('chat-badge-btn');
    const chatWindowBox = document.getElementById('chat-window-box');
    
    if (!chatWindowBox || !chatBadgeBtn) return;
    
    if (chatWindowBox.style.display === 'flex') {
        chatWindowBox.style.display = 'none';
        chatBadgeBtn.style.display = 'flex';
    } else {
        chatWindowBox.style.display = 'flex';
        chatBadgeBtn.style.display = 'none';
        
        const msgArea = document.getElementById('chat-messages-area');
        if (msgArea) msgArea.scrollTop = msgArea.scrollHeight;
    }
}

// XỬ LÝ GỬI TIN NHẮN & PHẢN HỒI TỰ ĐỘNG KHI CHAT
function sendChatMessage() {
    const inputEl = document.getElementById('chat-msg-input');
    const msgArea = document.getElementById('chat-messages-area');
    
    if (!inputEl || !msgArea || inputEl.value.trim() === '') return;
    
    const userText = inputEl.value.trim();
    
    const userBubble = document.createElement('div');
    userBubble.className = 'msg-bubble user';
    userBubble.innerText = userText;
    msgArea.appendChild(userBubble);
    
    inputEl.value = '';
    msgArea.scrollTop = msgArea.scrollHeight;
    
    setTimeout(() => {
        const botBubble = document.createElement('div');
        botBubble.className = 'msg-bubble bot';
        
        const lowerText = userText.toLowerCase();
        if (lowerText.includes('game') || lowerText.includes('nạp') || lowerText.includes('tft') || lowerText.includes('lol')) {
            botBubble.innerText = "🎮 Các dịch vụ game TFT, LOL, Valorant, WildRift đang có chiết khấu cực kỳ tốt. Bạn cần hỗ trợ nạp qua tài khoản hay quét QR ạ?";
        } else if (lowerText.includes('mạng xã hội') || lowerText.includes('wechat') || lowerText.includes('qq')) {
            botBubble.innerText = "🌐 Dịch vụ mở khóa, quét mã và bảo mật tài khoản WeChat/QQ đang hoạt động rất ổn định. Bạn gửi tài khoản cần hỗ trợ qua đây nhé!";
        } else {
            botBubble.innerText = "⚡ Zenus đã nhận được yêu cầu. Vui lòng đợi trong giây lát hoặc bạn có thể nhấn sao chép SĐT ở đầu trang để gọi trực tiếp nhé!";
        }
        
        msgArea.appendChild(botBubble);
        msgArea.scrollTop = msgArea.scrollHeight;
        
        showToast("📩 Trợ lý Zenus vừa phản hồi tin nhắn của bạn!");
    }, 1000);
}

// GHI NHẬN LƯỢT CLICK VÀO LOCALSTORAGE
function handleTrackClick(cardId) {
    if (!cardId) return;
    let clicksData = JSON.parse(localStorage.getItem('zenus_interactions')) || {};
    clicksData[cardId] = (clicksData[cardId] || 0) + 1;
    localStorage.setItem('zenus_interactions', JSON.stringify(clicksData));
    updateStatsDOM();
}

// ĐỒNG BỘ DỮ LIỆU CLICK LÊN GIAO DIỆN
function updateStatsDOM() {
    let clicksData = JSON.parse(localStorage.getItem('zenus_interactions')) || {};
    let totalInteractions = 0;
    
    const cards = document.querySelectorAll('.card');
    cards.forEach(card => {
        const cardId = card.getAttribute('data-id');
        const count = clicksData[cardId] || 0;
        totalInteractions += count;
        
        const badge = card.querySelector('.click-badge');
        if (badge) {
            badge.innerText = `🔥 ${count}`;
        }
    });
    
    const totalEl = document.getElementById('total-clicks');
    if (totalEl) {
        totalEl.innerText = totalInteractions;
    }
}

// TỰ ĐỘNG CẬP NHẬT LỜI CHÀO THEO THỜI GIAN
function setDynamicGreeting() {
    const greetingEl = document.getElementById('dynamic-greeting');
    if (!greetingEl) return;
    
    const currentHour = new Date().getHours();
    let greetingText = "👋 Xin chào!";
    
    if (currentHour >= 5 && currentHour < 12) {
        greetingText = "☀️ Chào buổi sáng tốt lành!";
    } else if (currentHour >= 12 && currentHour < 18) {
        greetingText = "⛅ Chào buổi chiều năng động!";
    } else {
        greetingText = "🌙 Chào buổi tối vui vẻ!";
    }
    
    greetingEl.innerText = greetingText;
}

// CUỘN LÊN ĐẦU TRANG
function scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// HIỂN THỊ TOAST THÔNG BÁO DƯỚI GÓC MÀN HÌNH
function showToast(message) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerText = message;

    container.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 2500);
}

// ĐÓNG POPUP PHÓNG TO ẢNH
function closePopup() {
    const popup = document.getElementById('popup');
    if (popup) popup.style.display = 'none';
}

// BẬT / TẮT DARK MODE
function toggleTheme() {
    const isDarkMode = document.body.classList.toggle("dark-mode");
    localStorage.setItem("theme", isDarkMode ? "dark" : "light");
}

// COPY SỐ ĐIỆN THOẠI TỰ ĐỘNG
function copyPhone() {
    const phoneElement = document.getElementById("phone-number");
    const phoneNumber = phoneElement ? phoneElement.innerText.trim() : "0373874352";

    navigator.clipboard.writeText(phoneNumber)
        .then(() => {
            showToast(`🎉 Đã sao chép SĐT thành công: ${phoneNumber}`);
        })
        .catch(err => {
            console.error("Lỗi copy: ", err);
            showToast("❌ Không thể copy tự động!");
        });
}

// CHIA SẺ TRANG (VIRAL)
function sharePage(event) {
    if (navigator.share) {
        navigator.share({
            title: 'Zenus Dashboard',
            text: 'Ghé thăm trang kết nối và dịch vụ mạng xã hội, game của Zenus nhé!',
            url: window.location.href
        })
        .catch((error) => console.log('Hủy chia sẻ:', error));
    } else {
        navigator.clipboard.writeText(window.location.href);
        showToast("💻 Đã copy link web vào bộ nhớ tạm!");
    }
}

// BỘ LỌC DANH MỤC (TABS FILTER)
function filterCategory(category, event) {
    const tabs = document.querySelectorAll('.tab-btn');
    tabs.forEach(tab => tab.classList.remove('active'));
    
    const targetButton = event.target.closest('.tab-btn');
    if (targetButton) {
        targetButton.classList.add('active');
    }

    currentCategory = category;
    filterCards();
}

// HÀM LỌC TỔNG HỢP (KẾT HỢP CẢ TAB DANH MỤC & TỪ KHÓA SEARCH)
function filterCards() {
    const cards = document.querySelectorAll('.card');
    
    cards.forEach(card => {
        const cardCategory = card.getAttribute('data-category');
        const cardTitle = card.querySelector('h3').innerText.toLowerCase();
        
        const matchesCategory = (cardCategory === currentCategory);
        const matchesSearch = cardTitle.includes(searchQuery);

        if (matchesCategory && matchesSearch) {
            card.style.display = 'flex';
        } else {
            card.style.display = 'none';
        }
    });
}