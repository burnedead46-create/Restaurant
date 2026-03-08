// Configuration
const CONFIG = {
    CURRENCY: 'MAD',
    WHATSAPP_PHONE: '212600000000', // Replace with actual restaurant number
    RESTAURANT_NAME: 'GourmetBites'
};

// State
let state = {
    menu: [],
    cart: [],
    categories: [],
    activeCategory: 'all',
    searchQuery: ''
};

// DOM Elements
const elements = {
    menuGrid: document.getElementById('menu-grid'),
    categoriesList: document.getElementById('categories-list'),
    cartBtn: document.getElementById('cart-btn'),
    cartCount: document.getElementById('cart-count'),
    cartDrawer: document.getElementById('cart-drawer'),
    cartOverlay: document.getElementById('cart-overlay'),
    closeCartBtn: document.getElementById('close-cart-btn'),
    cartItems: document.getElementById('cart-items'),
    cartSubtotal: document.getElementById('cart-subtotal'),
    cartTotal: document.getElementById('cart-total'),
    checkoutBtn: document.getElementById('checkout-btn'),
    sendWhatsappBtn: document.getElementById('send-whatsapp-btn'),
    orderForm: document.getElementById('order-form'),
    searchInput: document.getElementById('search-input'),
    toast: document.getElementById('toast'),
    addressGroup: document.getElementById('address-group')
};

// Initialization
async function init() {
    loadCart();
    await fetchMenu();
    renderCategories();
    renderMenu();
    setupEventListeners();
}

// Fetch Menu Data
async function fetchMenu() {
    try {
        const response = await fetch('menu.json');
        const data = await response.json();
        state.menu = data;
        
        // Extract unique categories
        const categories = new Set(data.map(item => item.category));
        state.categories = ['all', ...categories];
    } catch (error) {
        console.error('Error fetching menu:', error);
        elements.menuGrid.innerHTML = '<div class="error">Failed to load menu. Please try again.</div>';
    }
}

// Render Categories
function renderCategories() {
    elements.categoriesList.innerHTML = state.categories.map(cat => `
        <button class="category-chip ${cat === state.activeCategory ? 'active' : ''}" 
                data-category="${cat}">
            ${cat.charAt(0).toUpperCase() + cat.slice(1)}
        </button>
    `).join('');
}

// Render Menu Items
function renderMenu() {
    const filteredMenu = state.menu.filter(item => {
        const matchesCategory = state.activeCategory === 'all' || item.category === state.activeCategory;
        const matchesSearch = item.name.toLowerCase().includes(state.searchQuery.toLowerCase()) || 
                              item.description.toLowerCase().includes(state.searchQuery.toLowerCase());
        return matchesCategory && matchesSearch;
    });

    if (filteredMenu.length === 0) {
        elements.menuGrid.innerHTML = '<div class="no-results">No items found.</div>';
        return;
    }

    elements.menuGrid.innerHTML = filteredMenu.map(item => {
        const cartItem = state.cart.find(i => i.id === item.id);
        const qty = cartItem ? cartItem.qty : 0;

        return `
        <div class="meal-card">
            <img src="${item.image}" alt="${item.name}" class="meal-image" loading="lazy">
            <div class="meal-content">
                <div class="meal-header">
                    <h3 class="meal-title">${item.name}</h3>
                    <span class="meal-price">${item.price.toFixed(2)} ${CONFIG.CURRENCY}</span>
                </div>
                <p class="meal-desc">${item.description}</p>
                <div class="meal-actions">
                    ${qty > 0 ? `
                        <div class="qty-controls">
                            <button class="qty-btn" onclick="updateItemQty('${item.id}', ${qty - 1})">-</button>
                            <span class="qty-val">${qty}</span>
                            <button class="qty-btn" onclick="updateItemQty('${item.id}', ${qty + 1})">+</button>
                        </div>
                    ` : `
                        <button class="btn btn-primary" onclick="addToCart('${item.id}')" ${!item.available ? 'disabled' : ''}>
                            ${item.available ? 'Add to Cart' : 'Unavailable'}
                        </button>
                    `}
                </div>
            </div>
        </div>
    `}).join('');
}

// Cart Logic
function addToCart(itemId) {
    const item = state.menu.find(i => i.id === itemId);
    if (!item) return;

    const existingItem = state.cart.find(i => i.id === itemId);
    if (existingItem) {
        existingItem.qty++;
    } else {
        state.cart.push({ ...item, qty: 1 });
    }

    saveCart();
    updateCartUI();
    renderMenu(); // Re-render to show qty controls
    showToast(`Added ${item.name} to cart`);
}

function updateItemQty(itemId, newQty) {
    if (newQty <= 0) {
        state.cart = state.cart.filter(i => i.id !== itemId);
    } else {
        const item = state.cart.find(i => i.id === itemId);
        if (item) item.qty = newQty;
    }

    saveCart();
    updateCartUI();
    renderMenu();
}

function saveCart() {
    localStorage.setItem('restaurant_cart', JSON.stringify(state.cart));
}

function loadCart() {
    const saved = localStorage.getItem('restaurant_cart');
    if (saved) {
        state.cart = JSON.parse(saved);
        updateCartUI();
    }
}

function updateCartUI() {
    // Update Badge
    const totalQty = state.cart.reduce((sum, item) => sum + item.qty, 0);
    elements.cartCount.textContent = totalQty;
    elements.cartCount.classList.toggle('hidden', totalQty === 0);

    // Update Cart Drawer List
    if (state.cart.length === 0) {
        elements.cartItems.innerHTML = '<div class="empty-cart-msg">Your cart is empty.</div>';
        elements.checkoutBtn.disabled = true;
    } else {
        elements.cartItems.innerHTML = state.cart.map(item => `
            <div class="cart-item">
                <div class="cart-item-info">
                    <h4>${item.name}</h4>
                    <span class="cart-item-price">${item.price.toFixed(2)} ${CONFIG.CURRENCY}</span>
                </div>
                <div class="cart-item-controls">
                    <div class="qty-controls">
                        <button class="qty-btn" onclick="updateItemQty('${item.id}', ${item.qty - 1})">-</button>
                        <span class="qty-val">${item.qty}</span>
                        <button class="qty-btn" onclick="updateItemQty('${item.id}', ${item.qty + 1})">+</button>
                    </div>
                    <div style="font-weight: 600;">
                        ${(item.price * item.qty).toFixed(2)} ${CONFIG.CURRENCY}
                    </div>
                </div>
            </div>
        `).join('');
        elements.checkoutBtn.disabled = false;
    }

    // Update Totals
    const subtotal = state.cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    elements.cartSubtotal.textContent = `${subtotal.toFixed(2)} ${CONFIG.CURRENCY}`;
    elements.cartTotal.textContent = `${subtotal.toFixed(2)} ${CONFIG.CURRENCY}`;
}

// UI Interactions
function toggleCart(show) {
    elements.cartDrawer.classList.toggle('open', show);
    elements.cartOverlay.classList.toggle('open', show);
    if (!show) {
        // Reset checkout view if closing
        elements.orderForm.classList.add('hidden');
        elements.checkoutBtn.classList.remove('hidden');
        elements.sendWhatsappBtn.classList.add('hidden');
    }
}

function showToast(msg) {
    elements.toast.textContent = msg;
    elements.toast.classList.remove('hidden');
    // Reset animation
    elements.toast.style.animation = 'none';
    elements.toast.offsetHeight; /* trigger reflow */
    elements.toast.style.animation = null; 
    
    setTimeout(() => {
        elements.toast.classList.add('hidden');
    }, 3000);
}

// WhatsApp Integration
function prepareCheckout() {
    elements.orderForm.classList.remove('hidden');
    elements.checkoutBtn.classList.add('hidden');
    elements.sendWhatsappBtn.classList.remove('hidden');
    
    // Scroll to form
    elements.orderForm.scrollIntoView({ behavior: 'smooth' });
}

function sendOrder() {
    // Validation
    const orderType = document.querySelector('input[name="orderType"]:checked').value;
    const address = document.getElementById('customer-address').value;
    
    if (orderType === 'delivery' && !address.trim()) {
        alert('Please enter a delivery address.');
        return;
    }

    const name = document.getElementById('customer-name').value || 'Guest';
    const phone = document.getElementById('customer-phone').value || '';
    const notes = document.getElementById('order-notes').value || '';

    // Build Message
    let message = `*New Order @ ${CONFIG.RESTAURANT_NAME}*\n`;
    message += `--------------------------------\n`;
    message += `👤 *Customer:* ${name}\n`;
    if (phone) message += `📞 *Phone:* ${phone}\n`;
    message += `🚚 *Type:* ${orderType.toUpperCase()}\n`;
    if (orderType === 'delivery') message += `📍 *Address:* ${address}\n`;
    if (notes) message += `📝 *Notes:* ${notes}\n`;
    message += `--------------------------------\n`;
    message += `*Order Details:*\n`;

    state.cart.forEach(item => {
        message += `${item.qty}x ${item.name} (${(item.price * item.qty).toFixed(2)})\n`;
    });

    const total = state.cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    message += `--------------------------------\n`;
    message += `💰 *TOTAL: ${total.toFixed(2)} ${CONFIG.CURRENCY}*`;

    // Encode and Redirect
    const url = `https://wa.me/${CONFIG.WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
}

// Event Listeners
function setupEventListeners() {
    // Category Filtering
    elements.categoriesList.addEventListener('click', (e) => {
        if (e.target.classList.contains('category-chip')) {
            state.activeCategory = e.target.dataset.category;
            renderCategories();
            renderMenu();
        }
    });

    // Search
    elements.searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        renderMenu();
    });

    // Cart Toggles
    elements.cartBtn.addEventListener('click', () => toggleCart(true));
    elements.closeCartBtn.addEventListener('click', () => toggleCart(false));
    elements.cartOverlay.addEventListener('click', () => toggleCart(false));

    // Checkout Flow
    elements.checkoutBtn.addEventListener('click', prepareCheckout);
    elements.sendWhatsappBtn.addEventListener('click', sendOrder);

    // Order Type Toggle (Show/Hide Address)
    const orderTypeInputs = document.querySelectorAll('input[name="orderType"]');
    orderTypeInputs.forEach(input => {
        input.addEventListener('change', (e) => {
            if (e.target.value === 'pickup') {
                elements.addressGroup.classList.add('hidden');
            } else {
                elements.addressGroup.classList.remove('hidden');
            }
        });
    });

    // Global Functions for HTML onclick
    window.addToCart = addToCart;
    window.updateItemQty = updateItemQty;
}

// Start App
document.addEventListener('DOMContentLoaded', init);
