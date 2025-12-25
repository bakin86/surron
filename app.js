// App State
let currentUser = DB.getCurrentUser();
let cart = { items: [] }; // Initialize with empty cart
let currentPage = 'home';
let selectedCategory = 'All';
let editingProductId = null;

// Initialize app on load
document.addEventListener('DOMContentLoaded', async function() {
    // Load cart asynchronously
    await loadCart();
    
    initializeApp();
    setupEventListeners();
    updateNavbar();
    updateCartBadge();
    
    // Handle URL hash navigation
    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
});

async function loadCart() {
    try {
        cart = await DB.getCart();
        if (!cart || !cart.items) {
            cart = { items: [] };
        }
    } catch (error) {
        console.error('Error loading cart:', error);
        cart = { items: [] };
    }
}

function initializeApp() {
    // Load initial page
    const hash = window.location.hash.slice(1) || 'home';
    showPage(hash);
}

function setupEventListeners() {
    // Navbar toggle
    const navbarToggle = document.getElementById('navbarToggle');
    const navbarMenu = document.getElementById('navbarMenu');
    
    navbarToggle.addEventListener('click', function() {
        navbarMenu.classList.toggle('active');
        this.querySelector('.hamburger').classList.toggle('active');
    });

    // Close menu when clicking nav links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', function() {
            navbarMenu.classList.remove('active');
            navbarToggle.querySelector('.hamburger').classList.remove('active');
        });
    });

    // Logout button
    document.getElementById('logoutBtn').addEventListener('click', logout);

    // Login form
    document.getElementById('loginForm').addEventListener('submit', handleLogin);

    // Register form
    document.getElementById('registerForm').addEventListener('submit', handleRegister);

    // Search input
    document.getElementById('searchInput').addEventListener('input', handleSearch);

    // Admin form
    document.getElementById('productForm').addEventListener('submit', handleProductSubmit);
    document.getElementById('toggleAddProduct').addEventListener('click', toggleProductForm);
    document.getElementById('cancelProductBtn').addEventListener('click', cancelProductForm);
}

function handleHashChange() {
    const hash = window.location.hash.slice(1) || 'home';
    showPage(hash);
}

function showPage(pageName) {
    // Hide all pages
    document.querySelectorAll('.page-section').forEach(section => {
        section.style.display = 'none';
    });

    // Show selected page
    const page = document.getElementById(pageName);
    if (page) {
        page.style.display = 'block';
        currentPage = pageName;

        // Load page content
        switch(pageName) {
            case 'products':
                loadProducts();
                break;
            case 'cart':
                loadCartPage();
                break;
            case 'admin':
                if (currentUser && currentUser.role === 'admin') {
                    loadAdminDashboard();
                } else {
                    window.location.hash = '#login';
                }
                break;
            case 'orders':
                if (currentUser) {
                    loadUserOrders();
                } else {
                    window.location.hash = '#login';
                }
                break;
        }
    }
}

function updateNavbar() {
    const loginLink = document.getElementById('loginLink');
    const registerLink = document.getElementById('registerLink');
    const userGreeting = document.getElementById('userGreeting');
    const logoutBtn = document.getElementById('logoutBtn');
    const adminLink = document.getElementById('adminLink');
    const ordersLink = document.getElementById('ordersLink');

    if (currentUser) {
        loginLink.style.display = 'none';
        registerLink.style.display = 'none';
        userGreeting.style.display = 'inline';
        userGreeting.textContent = `Hello, ${currentUser.username}`;
        logoutBtn.style.display = 'inline';
        ordersLink.style.display = 'inline';

        if (currentUser.role === 'admin') {
            adminLink.style.display = 'inline';
        }
    } else {
        loginLink.style.display = 'inline';
        registerLink.style.display = 'inline';
        userGreeting.style.display = 'none';
        logoutBtn.style.display = 'none';
        adminLink.style.display = 'none';
        ordersLink.style.display = 'none';
    }
}

function updateCartBadge() {
    const cartBadge = document.getElementById('cartBadge');
    if (cart && cart.items && Array.isArray(cart.items)) {
        const totalItems = cart.items.reduce((sum, item) => sum + item.quantity, 0);
        cartBadge.textContent = totalItems;
    } else {
        cartBadge.textContent = '0';
    }
}

// Authentication
async function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;
    const errorDiv = document.getElementById('loginError');

    try {
        const result = await DB.login(username, password);
        
        if (result.success) {
            currentUser = result.data.user;
            await loadCart(); // Reload cart for logged in user
            updateNavbar();
            updateCartBadge();
            window.location.hash = '#home';
            document.getElementById('loginForm').reset();
            errorDiv.style.display = 'none';
        }
    } catch (error) {
        errorDiv.textContent = error.message || 'Login failed';
        errorDiv.style.display = 'block';
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const username = document.getElementById('registerUsername').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('registerConfirmPassword').value;
    const errorDiv = document.getElementById('registerError');

    if (password !== confirmPassword) {
        errorDiv.textContent = 'Passwords do not match';
        errorDiv.style.display = 'block';
        return;
    }

    try {
        const result = await DB.register(username, email, password);
        
        if (result.success) {
            currentUser = result.data.user;
            await loadCart();
            updateNavbar();
            updateCartBadge();
            window.location.hash = '#home';
            document.getElementById('registerForm').reset();
            errorDiv.style.display = 'none';
        }
    } catch (error) {
        errorDiv.textContent = error.message || 'Registration failed';
        errorDiv.style.display = 'block';
    }
}

function logout() {
    DB.logout();
    currentUser = null;
    cart = { items: [] };
    updateNavbar();
    updateCartBadge();
    window.location.hash = '#home';
}

// Products
async function loadProducts() {
    try {
        const products = await DB.getAllProducts(selectedCategory, document.getElementById('searchInput').value);
        displayProducts(products);
        displayCategoryFilters();
    } catch (error) {
        console.error('Error loading products:', error);
    }
}

function displayProducts(products) {
    const grid = document.getElementById('productsGrid');
    
    if (products.length === 0) {
        grid.innerHTML = '<p class="no-products">No products found</p>';
        return;
    }

    grid.innerHTML = products.map(product => `
        <div class="glass-surface product-card">
            <div class="product-image">
                <img src="${product.image}" alt="${product.name}" onerror="this.src='https://via.placeholder.com/300x200?text=No+Image'">
            </div>
            <div class="product-info">
                <span class="product-category">${product.category}</span>
                <h3 class="product-name">${product.name}</h3>
                <p class="product-description">${product.description.substring(0, 100)}...</p>
                <div class="product-footer">
                    <span class="product-price">$${product.price.toFixed(2)}</span>
                    <span class="product-stock ${product.stock < 5 ? 'low-stock' : ''}">
                        ${product.stock > 0 ? `Stock: ${product.stock}` : 'Out of Stock'}
                    </span>
                </div>
                <div class="product-actions">
                    <button class="btn btn-primary" onclick="addToCart('${product.id}')" ${product.stock === 0 ? 'disabled' : ''}>
                        Add to Cart
                    </button>
                    <button class="btn btn-secondary" onclick="viewProduct('${product.id}')">
                        View Details
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function displayCategoryFilters() {
    const filtersDiv = document.getElementById('categoryFilters');
    const categories = DB.getCategories();

    filtersDiv.innerHTML = categories.map(category => `
        <button class="category-filter ${selectedCategory === category ? 'active' : ''}" 
                onclick="filterByCategory('${category}')">
            ${category}
        </button>
    `).join('');
}

function filterByCategory(category) {
    selectedCategory = category;
    loadProducts();
}

function handleSearch(e) {
    loadProducts();
}

async function viewProduct(productId) {
    try {
        const product = await DB.getProduct(productId);
        if (!product) return;

        const modal = document.getElementById('productModal');
        const content = document.getElementById('productDetailContent');

        content.innerHTML = `
            <div class="product-detail">
                <img src="${product.image}" alt="${product.name}" class="product-detail-image">
                <div class="product-detail-info">
                    <span class="product-category">${product.category}</span>
                    <h2>${product.name}</h2>
                    <p class="product-detail-description">${product.description}</p>
                    <div class="product-detail-meta">
                        <span class="product-price">$${product.price.toFixed(2)}</span>
                        <span class="product-stock">Stock: ${product.stock}</span>
                    </div>
                    <button class="btn btn-primary" onclick="addToCart('${product.id}')" ${product.stock === 0 ? 'disabled' : ''}>
                        Add to Cart
                    </button>
                </div>
            </div>
        `;

        modal.style.display = 'flex';
    } catch (error) {
        console.error('Error viewing product:', error);
    }
}

// Close modal
document.addEventListener('click', function(e) {
    const productModal = document.getElementById('productModal');
    const checkoutModal = document.getElementById('checkoutModal');
    
    if (e.target.classList.contains('close-modal')) {
        if (productModal) productModal.style.display = 'none';
        if (checkoutModal) checkoutModal.style.display = 'none';
    }
    
    if (e.target === productModal) {
        productModal.style.display = 'none';
    }
    
    if (e.target === checkoutModal) {
        checkoutModal.style.display = 'none';
    }
});

async function addToCart(productId) {
    if (!currentUser) {
        alert('Please login to add items to cart');
        window.location.hash = '#login';
        return;
    }

    try {
        await DB.addToCart(productId, 1);
        await loadCart(); // Reload cart
        updateCartBadge();
        alert('Product added to cart!');
    } catch (error) {
        console.error('Error adding to cart:', error);
        alert('Failed to add to cart: ' + error.message);
    }
}

// Cart
async function loadCartPage() {
    try {
        await loadCart();
        displayCart();
    } catch (error) {
        console.error('Error loading cart:', error);
    }
}

function displayCart() {
    const cartContent = document.getElementById('cartContent');

    if (!cart || !cart.items || cart.items.length === 0) {
        cartContent.innerHTML = `
            <div class="empty-cart glass-surface">
                <h2>Your cart is empty</h2>
                <p>Add some products to get started!</p>
                <a href="#products" class="btn btn-primary">Shop Now</a>
            </div>
        `;
        return;
    }

    const total = cart.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    cartContent.innerHTML = `
        <div class="cart-items">
            ${cart.items.map(item => `
                <div class="glass-surface cart-item">
                    <img src="${item.image}" alt="${item.name}">
                    <div class="cart-item-info">
                        <h3>${item.name}</h3>
                        <p class="cart-item-price">$${item.price.toFixed(2)}</p>
                    </div>
                    <div class="cart-item-actions">
                        <div class="quantity-controls">
                            <button onclick="updateCartItemQuantity('${item.id}', ${item.quantity - 1})">-</button>
                            <span>${item.quantity}</span>
                            <button onclick="updateCartItemQuantity('${item.id}', ${item.quantity + 1})">+</button>
                        </div>
                        <button class="btn-remove" onclick="removeFromCart('${item.id}')">Remove</button>
                    </div>
                    <div class="cart-item-total">
                        $${(item.price * item.quantity).toFixed(2)}
                    </div>
                </div>
            `).join('')}
        </div>
        <div class="cart-summary glass-surface">
            <h3>Order Summary</h3>
            <div class="summary-row">
                <span>Subtotal:</span>
                <span>$${total.toFixed(2)}</span>
            </div>
            <div class="summary-row total">
                <span>Total:</span>
                <span>$${total.toFixed(2)}</span>
            </div>
            <button class="btn btn-primary" onclick="checkout()">Proceed to Checkout</button>
        </div>
    `;
}

async function updateCartItemQuantity(productId, newQuantity) {
    if (newQuantity < 1) {
        await removeFromCart(productId);
        return;
    }

    try {
        await DB.updateCartItem(productId, newQuantity);
        await loadCart();
        displayCart();
        updateCartBadge();
    } catch (error) {
        console.error('Error updating cart:', error);
    }
}

async function removeFromCart(productId) {
    try {
        await DB.removeFromCart(productId);
        await loadCart();
        displayCart();
        updateCartBadge();
    } catch (error) {
        console.error('Error removing from cart:', error);
    }
}

async function checkout() {
    if (!cart || !cart.items || cart.items.length === 0) {
        alert('Your cart is empty');
        return;
    }

    // Show checkout modal
    showCheckoutModal();
}

function showCheckoutModal() {
    const modal = document.getElementById('checkoutModal');
    const total = cart.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    // Display order summary
    const summaryHTML = `
        ${cart.items.map(item => `
            <div class="summary-item">
                <span>${item.name} × ${item.quantity}</span>
                <span>$${(item.price * item.quantity).toFixed(2)}</span>
            </div>
        `).join('')}
        <div class="summary-item">
            <span>Total</span>
            <span>$${total.toFixed(2)}</span>
        </div>
    `;
    
    document.getElementById('checkoutSummary').innerHTML = summaryHTML;
    
    // Set up payment method selection
    setupPaymentMethods();
    
    modal.style.display = 'block';
    
    // Add event listeners
    document.getElementById('cancelCheckout').onclick = () => {
        modal.style.display = 'none';
    };
    
    document.getElementById('confirmOrder').onclick = processOrder;
}

function setupPaymentMethods() {
    const paymentOptions = document.querySelectorAll('.payment-option');
    const paymentDetailsSection = document.getElementById('paymentDetailsSection');
    
    paymentOptions.forEach(option => {
        option.addEventListener('click', function() {
            // Remove selected class from all options
            paymentOptions.forEach(opt => opt.classList.remove('selected'));
            // Add selected class to clicked option
            this.classList.add('selected');
            // Check the radio button
            this.querySelector('input[type="radio"]').checked = true;
            
            // Show appropriate payment details form
            const method = this.querySelector('input[type="radio"]').value;
            showPaymentDetails(method);
        });
    });
    
    // Show initial payment details (card by default)
    showPaymentDetails('card');
}

function showPaymentDetails(method) {
    const detailsSection = document.getElementById('paymentDetailsSection');
    let detailsHTML = '';
    
    switch(method) {
        case 'card':
            detailsHTML = `
                <h3>Card Details</h3>
                <div class="payment-details-form">
                    <div class="form-group">
                        <label for="cardNumber">Card Number</label>
                        <input type="text" id="cardNumber" placeholder="1234 5678 9012 3456" maxlength="19">
                    </div>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                        <div class="form-group">
                            <label for="expiryDate">Expiry Date</label>
                            <input type="text" id="expiryDate" placeholder="MM/YY" maxlength="5">
                        </div>
                        <div class="form-group">
                            <label for="cvv">CVV</label>
                            <input type="text" id="cvv" placeholder="123" maxlength="3">
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="cardName">Cardholder Name</label>
                        <input type="text" id="cardName" placeholder="John Doe">
                    </div>
                </div>
            `;
            break;
            
        case 'paypal':
            detailsHTML = `
                <h3>PayPal Payment</h3>
                <div class="payment-details-form">
                    <div class="form-group">
                        <label for="paypalEmail">PayPal Email</label>
                        <input type="email" id="paypalEmail" placeholder="your@email.com">
                    </div>
                    <p style="color: rgba(255, 255, 255, 0.6); font-size: 14px;">
                        You will be redirected to PayPal to complete your payment securely.
                    </p>
                </div>
            `;
            break;
            
        case 'crypto':
            detailsHTML = `
                <h3>Cryptocurrency Payment</h3>
                <div class="payment-details-form">
                    <div class="form-group">
                        <label for="cryptoType">Select Cryptocurrency</label>
                        <select id="cryptoType">
                            <option value="btc">Bitcoin (BTC)</option>
                            <option value="eth">Ethereum (ETH)</option>
                            <option value="usdt">Tether (USDT)</option>
                        </select>
                    </div>
                    <div class="crypto-address">
                        <strong>Payment Address:</strong><br>
                        <span id="cryptoAddress">bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh</span>
                    </div>
                    <p style="color: rgba(255, 255, 255, 0.6); font-size: 14px;">
                        Send the exact amount to the address above. Your order will be processed after confirmation.
                    </p>
                </div>
            `;
            break;
            
        case 'bank':
            detailsHTML = `
                <h3>Bank Transfer Details</h3>
                <div class="payment-details-form">
                    <div class="bank-details">
                        <p><strong>Bank Name:</strong> Surron Parts Bank</p>
                        <p><strong>Account Name:</strong> ALT-F4 Technologies</p>
                        <p><strong>Account Number:</strong> 1234567890</p>
                        <p><strong>Routing Number:</strong> 987654321</p>
                        <p><strong>SWIFT Code:</strong> SRPBMN12</p>
                    </div>
                    <div class="form-group">
                        <label for="transferReference">Transfer Reference Number</label>
                        <input type="text" id="transferReference" placeholder="Enter reference after transfer">
                    </div>
                    <p style="color: rgba(255, 255, 255, 0.6); font-size: 14px;">
                        Please use your order number as reference when making the transfer.
                    </p>
                </div>
            `;
            break;
            
        case 'cod':
            detailsHTML = `
                <h3>Cash on Delivery</h3>
                <div class="payment-details-form">
                    <div class="form-group">
                        <label for="codPhone">Contact Phone Number</label>
                        <input type="tel" id="codPhone" placeholder="+976 XXXX XXXX">
                    </div>
                    <div class="form-group">
                        <label for="codAddress">Delivery Address</label>
                        <input type="text" id="codAddress" placeholder="Enter your full address">
                    </div>
                    <p style="color: rgba(255, 255, 255, 0.6); font-size: 14px;">
                        Please ensure someone is available to receive the package and make payment.
                    </p>
                </div>
            `;
            break;
    }
    
    detailsSection.innerHTML = detailsHTML;
    
    // Add crypto type change listener
    if (method === 'crypto') {
        document.getElementById('cryptoType').addEventListener('change', function() {
            const addresses = {
                btc: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
                eth: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb4',
                usdt: 'TYASr5UV6HEcXatwdFQfmLVUqQQQMUxHLS'
            };
            document.getElementById('cryptoAddress').textContent = addresses[this.value];
        });
    }
}

async function processOrder() {
    const selectedMethod = document.querySelector('input[name="paymentMethod"]:checked').value;
    const total = cart.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    // Validate payment details based on method
    if (!validatePaymentDetails(selectedMethod)) {
        return;
    }
    
    try {
        // Create order with payment method info
        const paymentInfo = {
            method: selectedMethod,
            status: selectedMethod === 'cod' ? 'pending' : 'paid'
        };
        
        await DB.createOrder(cart.items, total, paymentInfo);
        
        // Close modal
        document.getElementById('checkoutModal').style.display = 'none';
        
        // Show success message
        const methodNames = {
            card: 'Card',
            paypal: 'PayPal',
            crypto: 'Cryptocurrency',
            bank: 'Bank Transfer',
            cod: 'Cash on Delivery'
        };
        
        alert(`Order placed successfully!\nPayment Method: ${methodNames[selectedMethod]}\n\nThank you for your order!`);
        
        // Clear cart
        cart = { items: [] };
        displayCart();
        updateCartBadge();
        
        // Redirect to orders page
        window.location.hash = '#orders';
    } catch (error) {
        console.error('Error creating order:', error);
        alert('Failed to create order: ' + error.message);
    }
}

function validatePaymentDetails(method) {
    switch(method) {
        case 'card':
            const cardNumber = document.getElementById('cardNumber').value;
            const expiryDate = document.getElementById('expiryDate').value;
            const cvv = document.getElementById('cvv').value;
            const cardName = document.getElementById('cardName').value;
            
            if (!cardNumber || !expiryDate || !cvv || !cardName) {
                alert('Please fill in all card details');
                return false;
            }
            break;
            
        case 'paypal':
            const paypalEmail = document.getElementById('paypalEmail').value;
            if (!paypalEmail) {
                alert('Please enter your PayPal email');
                return false;
            }
            break;
            
        case 'bank':
            // Bank transfer can proceed without reference initially
            break;
            
        case 'cod':
            const codPhone = document.getElementById('codPhone').value;
            const codAddress = document.getElementById('codAddress').value;
            
            if (!codPhone || !codAddress) {
                alert('Please provide phone number and delivery address');
                return false;
            }
            break;
    }
    
    return true;
}

// Orders
async function loadUserOrders() {
    try {
        const orders = await DB.getAllOrders();
        displayOrders(orders);
    } catch (error) {
        console.error('Error loading orders:', error);
    }
}

function displayOrders(orders) {
    const ordersContent = document.getElementById('ordersContent');

    if (orders.length === 0) {
        ordersContent.innerHTML = `
            <div class="empty-orders glass-surface">
                <h2>No orders yet</h2>
                <p>Start shopping to create your first order!</p>
                <a href="#products" class="btn btn-primary">Shop Now</a>
            </div>
        `;
        return;
    }

    ordersContent.innerHTML = orders.map(order => `
        <div class="glass-surface order-card">
            <div class="order-header">
                <h3>Order #${order.id}</h3>
                <span class="order-status status-${order.status}">${order.status}</span>
            </div>
            <div class="order-details">
                <p><strong>Date:</strong> ${new Date(order.createdAt).toLocaleDateString()}</p>
                <p><strong>Total:</strong> $${order.totalAmount.toFixed(2)}</p>
                <p><strong>Items:</strong> ${order.items.length}</p>
            </div>
            <div class="order-items">
                ${order.items.map(item => `
                    <div class="order-item">
                        <span>${item.name} x ${item.quantity}</span>
                        <span>$${(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                `).join('')}
            </div>
        </div>
    `).join('');
}

// Admin Dashboard
async function loadAdminDashboard() {
    try {
        const [products, stats] = await Promise.all([
            DB.getAllProducts(),
            DB.getDashboardStats()
        ]);

        displayAdminStats(stats);
        displayAdminProducts(products);
        await loadAdminOrders();
    } catch (error) {
        console.error('Error loading admin dashboard:', error);
    }
}

function displayAdminStats(stats) {
    document.getElementById('productCount').textContent = stats.productCount || 0;
    document.getElementById('totalOrders').textContent = stats.totalOrders || 0;
    document.getElementById('totalRevenue').textContent = `$${(stats.totalRevenue || 0).toFixed(2)}`;
    document.getElementById('pendingOrders').textContent = stats.pendingOrders || 0;
}

function displayAdminProducts(products) {
    const container = document.getElementById('adminProductsList');

    container.innerHTML = `
        <table class="admin-table">
            <thead>
                <tr>
                    <th>Name</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
                ${products.map(product => `
                    <tr>
                        <td>${product.name}</td>
                        <td>${product.category}</td>
                        <td>$${product.price.toFixed(2)}</td>
                        <td>${product.stock}</td>
                        <td>
                            <button class="btn-edit" onclick="editProduct('${product.id}')">Edit</button>
                            <button class="btn-delete" onclick="deleteProduct('${product.id}')">Delete</button>
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

async function loadAdminOrders() {
    try {
        const orders = await DB.getAllOrders();
        displayAdminOrders(orders);
    } catch (error) {
        console.error('Error loading admin orders:', error);
    }
}

function displayAdminOrders(orders) {
    const container = document.getElementById('adminOrdersList');

    container.innerHTML = `
        <table class="admin-table">
            <thead>
                <tr>
                    <th>Order ID</th>
                    <th>Date</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
                ${orders.map(order => `
                    <tr>
                        <td>#${order.id}</td>
                        <td>${new Date(order.createdAt).toLocaleDateString()}</td>
                        <td>$${order.totalAmount.toFixed(2)}</td>
                        <td>
                            <select onchange="updateOrderStatus('${order.id}', this.value)" class="status-select">
                                <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>Pending</option>
                                <option value="processing" ${order.status === 'processing' ? 'selected' : ''}>Processing</option>
                                <option value="shipped" ${order.status === 'shipped' ? 'selected' : ''}>Shipped</option>
                                <option value="delivered" ${order.status === 'delivered' ? 'selected' : ''}>Delivered</option>
                                <option value="cancelled" ${order.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                            </select>
                        </td>
                        <td>
                            <button class="btn-view" onclick="viewOrder('${order.id}')">View</button>
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

async function updateOrderStatus(orderId, newStatus) {
    try {
        await DB.updateOrderStatus(orderId, newStatus);
        alert('Order status updated!');
        await loadAdminOrders();
    } catch (error) {
        console.error('Error updating order status:', error);
        alert('Failed to update order status');
    }
}

function viewOrder(orderId) {
    // Simple implementation - could be enhanced with a modal
    alert('Viewing order #' + orderId);
}

// Product Form
function toggleProductForm() {
    const form = document.getElementById('addProductForm');
    const title = document.getElementById('formTitle');
    
    if (form.style.display === 'none' || !form.style.display) {
        form.style.display = 'block';
        title.textContent = 'Add New Product';
        editingProductId = null;
        document.getElementById('productForm').reset();
    } else {
        form.style.display = 'none';
    }
}

function cancelProductForm() {
    document.getElementById('addProductForm').style.display = 'none';
    document.getElementById('productForm').reset();
    editingProductId = null;
}

async function handleProductSubmit(e) {
    e.preventDefault();

    const productData = {
        name: document.getElementById('productName').value,
        category: document.getElementById('productCategory').value,
        price: parseFloat(document.getElementById('productPrice').value),
        stock: parseInt(document.getElementById('productStock').value),
        image: document.getElementById('productImage').value,
        description: document.getElementById('productDescription').value
    };

    try {
        if (editingProductId) {
            await DB.updateProduct(editingProductId, productData);
            alert('Product updated successfully!');
        } else {
            await DB.createProduct(productData);
            alert('Product created successfully!');
        }

        cancelProductForm();
        await loadAdminDashboard();
    } catch (error) {
        console.error('Error saving product:', error);
        alert('Failed to save product: ' + error.message);
    }
}

async function editProduct(productId) {
    try {
        const product = await DB.getProduct(productId);
        if (!product) return;

        document.getElementById('formTitle').textContent = 'Edit Product';
        document.getElementById('editProductId').value = product.id;
        document.getElementById('productName').value = product.name;
        document.getElementById('productCategory').value = product.category;
        document.getElementById('productPrice').value = product.price;
        document.getElementById('productStock').value = product.stock;
        document.getElementById('productImage').value = product.image;
        document.getElementById('productDescription').value = product.description;

        document.getElementById('addProductForm').style.display = 'block';
        editingProductId = product.id;
    } catch (error) {
        console.error('Error loading product:', error);
    }
}

async function deleteProduct(productId) {
    if (!confirm('Are you sure you want to delete this product?')) {
        return;
    }

    try {
        await DB.deleteProduct(productId);
        alert('Product deleted successfully!');
        await loadAdminDashboard();
    } catch (error) {
        console.error('Error deleting product:', error);
        alert('Failed to delete product: ' + error.message);
    }
}
