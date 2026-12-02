const pics = {
    blue: 'images/small_blue_front.webp',
    pink: 'images/small_pink_front.webp',
    green: 'images/small_green_front.webp'
};

const names = {
    blue: 'Синій квітковий',
    pink: 'Рожевий квітковий',
    green: 'Зелений квітковий'
};

const API = 'https://domino-shop.onrender.com/api';

let color = 'blue';
let cart = [];

let selectedCity = null;
let selectedWarehouse = null;

let cityTimer = null;
let warehouseTimer = null;

const $ = id => document.getElementById(id);

// =================================
// СТИЛІ НОВОЇ ПОШТИ
// =================================

const npStyle = document.createElement('style');

npStyle.textContent = `
.np-field {
    position: relative;
    display: block;
}

.np-results {
    display: none;
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    z-index: 10000;
    max-height: 220px;
    overflow-y: auto;
    background: white;
    color: #222;
    border: 1px solid #ddd;
    border-radius: 8px;
    box-shadow: 0 5px 18px rgba(0,0,0,.15);
}

.np-results.show {
    display: block;
}

.np-results button {
    display: block;
    width: 100%;
    padding: 12px;
    border: 0;
    border-bottom: 1px solid #eee;
    background: white;
    color: #222;
    text-align: left;
    cursor: pointer;
    font-size: 14px;
}

.np-results button:hover {
    background: #f2f4f7;
}

.np-field input:disabled {
    background: #eee;
    cursor: not-allowed;
}
`;

document.head.appendChild(npStyle);

// =================================
// КОЛЬОРИ ТОВАРУ
// =================================

function updateColor() {
    $('smallPhoto').src = pics[color];
    $('colorText').textContent = names[color];

    document.querySelectorAll('[data-color]').forEach(b => {
        b.classList.toggle('active', b.dataset.color === color);
    });
}

document.querySelectorAll('[data-color]').forEach(b => {
    b.addEventListener('click', () => {
        color = b.dataset.color;
        updateColor();
    });
});

// =================================
// КОШИК
// =================================

function renderCart() {
    $('count').textContent = cart.reduce((s, x) => s + x.qty, 0);

    $('items').innerHTML = cart.length
        ? cart.map((x, i) => `
            <div class="cart-line">
                <div>
                    <b>${x.name}</b><br>
                    <span>${x.color}</span>
                    <div class="qty-controls">
                        <button type="button" data-minus="${i}">−</button>
                        <span>${x.qty} шт.</span>
                        <button type="button" data-plus="${i}">+</button>
                    </div>
                </div>
                <div>
                    <b>${x.price * x.qty} грн</b><br>
                    <button type="button" data-remove="${i}">Видалити</button>
                </div>
            </div>
        `).join('')
        : 'Кошик порожній';

    $('total').textContent = cart.reduce(
        (s, x) => s + x.price * x.qty, 0
    );

    $('checkout').disabled = !cart.length;

    $('items').querySelectorAll('[data-minus]').forEach(b => {
        b.onclick = () => changeQty(+b.dataset.minus, -1);
    });

    $('items').querySelectorAll('[data-plus]').forEach(b => {
        b.onclick = () => changeQty(+b.dataset.plus, 1);
    });

    $('items').querySelectorAll('[data-remove]').forEach(b => {
        b.onclick = () => {
            cart.splice(+b.dataset.remove, 1);
            renderCart();
        };
    });
}

function changeQty(i, d) {
    cart[i].qty += d;

    if (cart[i].qty <= 0) {
        cart.splice(i, 1);
    }

    renderCart();
}

document.querySelectorAll('.add').forEach(b => {
    b.addEventListener('click', () => {
        const c = b.dataset.name.startsWith('Малий')
            ? names[color]
            : 'Бежевий';

        const item = cart.find(
            x => x.name === b.dataset.name && x.color === c
        );

        if (item) {
            item.qty++;
        } else {
            cart.push({
                name: b.dataset.name,
                price: +b.dataset.price,
                color: c,
                qty: 1
            });
        }

        renderCart();
        cartPanel(true);
    });
});

// =================================
// ВІДКРИТТЯ КОШИКА
// =================================

function cartPanel(open) {
    $('cart').classList.toggle('open', open);
    $('shade').classList.toggle('show', open);
}

$('openCart').onclick = () => cartPanel(true);
$('closeCart').onclick = () => cartPanel(false);
$('shade').onclick = () => cartPanel(false);

// =================================
// ОФОРМЛЕННЯ ЗАМОВЛЕННЯ
// =================================

$('checkout').onclick = () => {
    if (!cart.length) return;

    $('checkoutSummary').innerHTML =
        cart.map(x =>
            `${x.name} (${x.color}) — ${x.qty} × ${x.price} грн`
        ).join('<br>') +
        `<hr><b>Разом: ${
            cart.reduce((s, x) => s + x.qty * x.price, 0)
        } грн</b>`;

    $('checkoutShade').classList.add('show');
    cartPanel(false);

    $('orderResult').hidden = true;
    $('orderForm').hidden = false;
};

$('closeCheckout').onclick = () => {
    $('checkoutShade').classList.remove('show');
};

$('checkoutShade').addEventListener('click', e => {
    if (e.target === $('checkoutShade')) {
        $('checkoutShade').classList.remove('show');
    }
});

// =================================
// НОВА ПОШТА — ПОШУК МІСТ
// =================================

const cityInput = $('npCity');
const cityResults = $('npCityResults');

const warehouseInput = $('npWarehouse');
const warehouseResults = $('npWarehouseResults');

function showResults(container, items, onSelect, getName) {
    container.replaceChildren();

    if (!items.length) {
        const empty = document.createElement('div');
        empty.textContent = 'Нічого не знайдено';
        empty.style.padding = '12px';
        container.appendChild(empty);
        container.classList.add('show');
        return;
    }

    items.forEach(item => {
        const button = document.createElement('button');

        button.type = 'button';
        button.textContent = getName(item);

        button.addEventListener('click', () => {
            onSelect(item);
            container.classList.remove('show');
        });

        container.appendChild(button);
    });

    container.classList.add('show');
}

cityInput.addEventListener('input', () => {
    clearTimeout(cityTimer);

    selectedCity = null;
    selectedWarehouse = null;

    warehouseInput.value = '';
    warehouseInput.disabled = true;

    cityResults.classList.remove('show');
    warehouseResults.classList.remove('show');

    const query = cityInput.value.trim();

    if (query.length < 2) return;

    cityTimer = setTimeout(async () => {
        try {
            const response = await fetch(
                `${API}/np/cities?q=${encodeURIComponent(query)}`
            );

            if (!response.ok) throw new Error();

            const cities = await response.json();

            if (cityInput.value.trim() !== query) return;

            showResults(
                cityResults,
                cities,
                city => {
                    selectedCity = city;
                    cityInput.value = city.name;

                    selectedWarehouse = null;

                    warehouseInput.value = '';
                    warehouseInput.disabled = false;
                    warehouseInput.placeholder =
                        'Почніть вводити номер або адресу';

                    loadWarehouses(city.ref);
                },
                city => city.area
                    ? `${city.name}, ${city.area}`
                    : city.name
            );

        } catch (error) {
            console.error(error);
            cityResults.classList.remove('show');
        }
    }, 350);
});

// =================================
// НОВА ПОШТА — ПОШУК ВІДДІЛЕНЬ
// =================================

let allWarehouses = [];

async function loadWarehouses(cityRef) {
    warehouseInput.disabled = true;
    warehouseInput.placeholder = 'Завантаження відділень...';

    try {
        const response = await fetch(
            `${API}/np/warehouses?cityRef=${encodeURIComponent(cityRef)}`
        );

        if (!response.ok) throw new Error();

        allWarehouses = await response.json();

        warehouseInput.disabled = false;
        warehouseInput.placeholder =
            'Введіть номер або адресу відділення';

    } catch (error) {
        console.error(error);

        warehouseInput.disabled = true;
        warehouseInput.placeholder =
            'Не вдалося завантажити відділення';
    }
}

warehouseInput.addEventListener('input', () => {
    clearTimeout(warehouseTimer);

    selectedWarehouse = null;

    warehouseResults.classList.remove('show');

    if (!selectedCity || !allWarehouses.length) return;

    const query = warehouseInput.value.trim().toLowerCase();

    if (query.length < 1) return;

    warehouseTimer = setTimeout(() => {
        const filtered = allWarehouses.filter(w =>
            w.name.toLowerCase().includes(query) ||
            String(w.number).includes(query)
        );

        showResults(
            warehouseResults,
            filtered.slice(0, 30),
            warehouse => {
                selectedWarehouse = warehouse;
                warehouseInput.value = warehouse.name;
            },
            warehouse => warehouse.name
        );
    }, 150);
});

// =================================
// ЗАКРИТТЯ СПИСКІВ
// =================================

document.addEventListener('click', e => {
    if (!e.target.closest('#npCity') &&
        !e.target.closest('#npCityResults')) {
        cityResults.classList.remove('show');
    }

    if (!e.target.closest('#npWarehouse') &&
        !e.target.closest('#npWarehouseResults')) {
        warehouseResults.classList.remove('show');
    }
});

// =================================
// ВІДПРАВЛЕННЯ ЗАМОВЛЕННЯ
// =================================

$('orderForm').addEventListener('submit', async e => {
    e.preventDefault();

    if (!cart.length) return;

    if (!selectedCity) {
        alert('Будь ласка, виберіть місто зі списку Нової пошти.');
        cityInput.focus();
        return;
    }

    if (!selectedWarehouse) {
        alert('Будь ласка, виберіть відділення або поштомат зі списку.');
        warehouseInput.focus();
        return;
    }

    const f = new FormData(e.currentTarget);

    const order = {
        surname: f.get('surname').trim(),
        firstName: f.get('firstName').trim(),
        phone: f.get('phone').trim(),

        city: selectedCity.name,
        cityRef: selectedCity.ref,

        branch: selectedWarehouse.name,
        warehouseRef: selectedWarehouse.ref,

        comment: f.get('comment').trim(),

        noCall: f.get('noCall') === 'on',

        items: cart.map(x => ({ ...x })),

        total: cart.reduce(
            (s, x) => s + x.qty * x.price, 0
        ),

        createdAt: new Date().toISOString()
    };

    const button = e.currentTarget.querySelector(
        'button[type="submit"]'
    );

    button.disabled = true;
    button.textContent = 'Відправлення...';

    try {
        const response = await fetch(
            `${API}/orders`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(order)
            }
        );

        if (!response.ok) {
            throw new Error('Помилка відправлення');
        }

        $('orderResult').hidden = false;
        $('orderResult').textContent =
            'Дякуємо! Ваше замовлення успішно передано.';

        $('orderForm').hidden = true;

        cart = [];
        renderCart();

    } catch (error) {
        console.error(error);

        $('orderResult').hidden = false;
        $('orderResult').textContent =
            'Не вдалося передати замовлення. Спробуйте ще раз.';

    } finally {
        button.disabled = false;
        button.textContent = 'Підтвердити замовлення';
    }
});

// =================================
// ЗБІЛЬШЕННЯ ФОТО
// =================================

document.querySelectorAll('.zoomable').forEach(img => {
    img.addEventListener('click', () => {
        $('viewerImage').src = img.src;
        $('imageViewer').classList.add('show');
    });
});

$('closeViewer').onclick = () => {
    $('imageViewer').classList.remove('show');
};

$('imageViewer').onclick = e => {
    if (e.target === $('imageViewer')) {
        $('imageViewer').classList.remove('show');
    }
};

renderCart();
