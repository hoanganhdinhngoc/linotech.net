// ==========================================
// LANGUAGE HELPERS
// ==========================================

function getCurrentLang() {
    if (window.SITE_LANG === 'vi') return 'vi';
    if (window.SITE_LANG === 'en') return 'en';
    const path = window.location.pathname || '';
    if (path === '/vi' || path.startsWith('/vi/')) return 'vi';
    return 'en';
}

function getLangBasePath(basePath, lang) {
    return lang === 'vi' ? basePath + 'vi/' : basePath;
}

// ==========================================
// SEND CONTACT FORM DATA TO CLOUDFLARE FUNCTIONS
// ==========================================

const CLOUDFLARE_API_CONTACT_URL = "/api/contact";

const CONTACT_MESSAGES = {
    en: {
        sending: 'Sending...',
        send: 'Send',
        success: 'Message sent successfully!',
        serverError: 'An error occurred. Please try again.',
        networkError: 'Network error. Please try again.'
    },
    vi: {
        sending: 'Đang gửi...',
        send: 'Gửi',
        success: 'Gửi thông tin thành công! Chúng tôi sẽ liên hệ lại sớm nhất.',
        serverError: 'Đã xảy ra lỗi. Vui lòng thử lại.',
        networkError: 'Lỗi kết nối mạng. Vui lòng thử lại.'
    }
};

// Function Setup Contact Form
function setupContactForm(lang = 'en') {
    const form = document.getElementById('linotechContactForm');
    if (!form) return;

    const messages = CONTACT_MESSAGES[lang] || CONTACT_MESSAGES.en;

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        const submitBtn = document.getElementById('submitBtn');
        const feedbackMsg = document.getElementById('formFeedback');

        // Lấy dữ liệu người dùng điền
        const payload = {
            fullName: document.getElementById('fFullName')?.value.trim() || '',
            email: document.getElementById('fEmail')?.value.trim() || '',
            phone: document.getElementById('fPhone')?.value.trim() || '',
            jobTitle: document.getElementById('fJobTitle')?.value.trim() || '',
            company: document.getElementById('fCompany')?.value.trim() || '',
            message: document.getElementById('fMessage')?.value.trim() || '',
            submittedAt: new Date().toISOString()
        };

        if (submitBtn) { submitBtn.disabled = true; submitBtn.innerText = messages.sending; }

        // Bắn dữ liệu về Cloudflare Functions
        fetch(CLOUDFLARE_API_CONTACT_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        })
        .then(res => res.json())
        .then(data => {
            if (data.status === 'success') {
                if (feedbackMsg) {
                    feedbackMsg.style.display = 'inline-block';
                    feedbackMsg.style.color = 'var(--primary-green)';
                    feedbackMsg.innerText = messages.success;
                }
                form.reset();
            } else {
                console.error("Server Error:", data.message);
                if (feedbackMsg) {
                    feedbackMsg.style.display = 'inline-block';
                    feedbackMsg.style.color = 'red';
                    feedbackMsg.innerText = messages.serverError;
                }
            }
        })
        .catch(err => {
            console.error("Fetch Error:", err);
            if (feedbackMsg) {
                feedbackMsg.style.display = 'inline-block';
                feedbackMsg.style.color = 'red';
                feedbackMsg.innerText = messages.networkError;
            }
        })
        .finally(() => {
            if (submitBtn) { submitBtn.disabled = false; submitBtn.innerText = messages.send; }
            if (feedbackMsg) { setTimeout(() => { feedbackMsg.style.display = 'none'; }, 5000); }
        });
    });
}

// ==========================================
// SMART CONTACT LINKS - SCROLL OR REDIRECT
// ==========================================
function setupSmartContactLinks() {
    const contactLinks = document.querySelectorAll('a[href$="#connect-section"]');
    const targetSection = document.getElementById('connect-section');

    contactLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            if (targetSection) {
                e.preventDefault();
                const headerOffset = 50; 

                const elementPosition = targetSection.getBoundingClientRect().top;
                const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

                window.scrollTo({
                    top: offsetPosition,
                    behavior: 'smooth'
                });

                history.pushState(null, null, '#connect-section');
            } 
        });
    });
}

// ==========================================
// MOBILE DROPDOWN HANDLER
// ==========================================
function setupMobileDropdown() {
    // Bắt sự kiện trên toàn bộ thẻ <li> thay vì chỉ bắt ở thẻ <a>
    const dropdownLi = document.querySelector('.has-dropdown');
    const dropdownLink = document.querySelector('.has-dropdown > a');
    
    if (!dropdownLi || !dropdownLink) return;

    dropdownLi.addEventListener('click', function (e) {
        if (window.innerWidth <= 992) {
            // Kiểm tra trạng thái hiện tại (Đang mở hay Đóng)
            const isOpen = this.classList.contains('mobile-open');
            
            // Kiểm tra xem User bấm đích danh vào chữ Solutions hay bấm vào khoảng trống rìa ngoài
            const isClickOnLink = e.target === dropdownLink || dropdownLink.contains(e.target);

            // NẾU: Menu đang MỞ + Bấm đúng vào vùng chữ -> Cho phép chuyển thẳng sang trang Solutions
            if (isOpen && isClickOnLink) {
                return; // Thoát hàm, để trình duyệt chuyển trang tự nhiên
            }

            // TẤT CẢ CÁC TRƯỜNG HỢP CÒN LẠI:
            // - Đang đóng (bấm đâu cũng mở)
            // - Đang mở (nhưng bấm ra rìa ngoài chữ -> đóng lại)
            e.preventDefault();
            this.classList.toggle('mobile-open');
        }
    });
}

// ==========================================
// LANGUAGE SWITCHER (EN / VN)
// ==========================================
function setupLanguageSwitcher(currentLang) {
    const langLinks = document.querySelectorAll('.lang-link[data-lang]');
    if (!langLinks.length) return;

    let pagePath = '';
    if (typeof window.PAGE_PATH === 'string') {
        pagePath = window.PAGE_PATH;
    } else {
        let p = window.location.pathname || '/';
        if (p === '/vi' || p === '/vi/') {
            p = '';
        } else if (p.startsWith('/vi/')) {
            p = p.slice(4);
        } else {
            p = p.replace(/^\/+/, '');
        }
        p = p.replace(/index\.html$/i, '');
        if (p && !p.endsWith('/')) p += '/';
        pagePath = p;
    }

    const basePath = window.ROOT_PATH || './';

    langLinks.forEach(link => {
        const targetLang = link.getAttribute('data-lang');
        if (!targetLang) return;

        const targetBase = getLangBasePath(basePath, targetLang);
        const suffix = window.location.protocol === 'file:' ? (pagePath + 'index.html') : pagePath;
        const buildTargetUrl = () => targetBase + suffix + (window.location.hash || '');

        link.setAttribute('href', buildTargetUrl());
        link.classList.toggle('active', targetLang === currentLang);

        link.addEventListener('click', function (e) {
            if (targetLang === currentLang) {
                e.preventDefault();
                return;
            }
            try {
                localStorage.setItem('linotech_lang', targetLang);
            } catch (_) {}
            this.setAttribute('href', buildTargetUrl());
        });
    });
}

// ==========================================
// LOAD COMPONENTS & REPLACE PATHS (TỐI ƯU HÓA PROMISE)
// ==========================================
async function loadComponent(placeholderId, filePath, lang = 'en') {
    const placeholder = document.getElementById(placeholderId);
    if (!placeholder) return; 

    try {
        const response = await fetch(filePath);
        if (!response.ok) throw new Error(`Cannot fetch ${filePath}`);
        
        let html = await response.text();
        
        // Thay thế biến {{ROOT_PATH}} và {{LANG_ROOT}} bằng đường dẫn tương đối của trang hiện tại
        const basePath = window.ROOT_PATH || './';
        const langRoot = getLangBasePath(basePath, lang);
        html = html.replace(/\{\{ROOT_PATH\}\}/g, basePath);
        html = html.replace(/\{\{LANG_ROOT\}\}/g, langRoot);
        
        placeholder.innerHTML = html;
    } catch (error) {
        console.error("Lỗi khi load component:", error);
    }
}


// Khởi chạy khi DOM sẵn sàng bằng async/await
document.addEventListener("DOMContentLoaded", async () => {
    const basePath = window.ROOT_PATH || './';
    const lang = getCurrentLang();
    const isVi = lang === 'vi';
    
    // Tải song song cả 3 component để tăng tốc độ hiển thị
    await Promise.all([
        loadComponent('header-placeholder', basePath + (isVi ? 'common/header-vi.html' : 'common/header.html'), lang),
        loadComponent('connect-placeholder', basePath + (isVi ? 'common/connect-vi.html' : 'common/connect.html'), lang),
        loadComponent('footer-placeholder', basePath + (isVi ? 'common/footer-vi.html' : 'common/footer.html'), lang)
    ]);

    // Chỉ gọi hàm setup 1 lần duy nhất sau khi mọi HTML đã được chèn vào trang
    setupContactForm(lang);
    setupSmartContactLinks();
    setupMobileDropdown();
    setupLanguageSwitcher(lang);
});

// ==========================================
// GLOBAL FAVICON FIX
// ==========================================
// Tự động chuẩn hóa Favicon cho mọi trang trên hệ thống Linotech
(function() {
    // 1. Tự động tính toán đường dẫn tương đối từ trang hiện tại ra ngoài Root
    const basePath = window.ROOT_PATH || './'; 
    
    // 2. Nối đường dẫn tương đối vào thư mục cdn
    const iconPath = basePath + 'cdn/images/icon-dark.png'; 
    
    // Tìm xem trang hiện tại đã có thẻ icon chưa
    let link = document.querySelector("link[rel~='icon']");
    
    // Nếu chưa có thì tự động tạo mới
    if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
    }
    
    // Ép đường dẫn ảnh về chuẩn
    link.href = iconPath;
})();
