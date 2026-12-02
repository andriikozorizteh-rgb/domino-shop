require('dotenv').config();

const express = require('express');

const app = express();

app.use((req, res, next) => {
    console.log('ЗАПИТ:', req.method, req.url);
    next();
});

// CORS
app.use((req, res, next) => {
    res.setHeader(
        'Access-Control-Allow-Origin',
        'https://andriikozorizteh-rgb.github.io'
    );

    res.setHeader(
        'Access-Control-Allow-Methods',
        'GET, POST, OPTIONS'
    );

    res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type'
    );

    if (req.method === 'OPTIONS') {
        return res.sendStatus(204);
    }

    next();
});

app.use(express.json());
app.use(express.static(__dirname));

const NP_URL = 'https://api.novaposhta.ua/v2.0/json/';

// ==================================
// ЗАПИТИ ДО НОВОЇ ПОШТИ
// ==================================

async function novaPoshtaRequest(method, properties) {

    const apiKey = process.env.NOVA_POSHTA_API_KEY;

    if (!apiKey) {
        throw new Error('Не налаштований API-ключ Нової пошти');
    }

    const response = await fetch(NP_URL, {
        method: 'POST',

        headers: {
            'Content-Type': 'application/json'
        },

        body: JSON.stringify({
            apiKey: apiKey,
            modelName: 'Address',
            calledMethod: method,
            methodProperties: properties
        })
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
        console.error('Nova Poshta error:', result.errors);
        throw new Error('Помилка API Нової пошти');
    }

    return result.data;
}

// ==================================
// ПОШУК МІСТ
// ==================================

app.get('/api/np/cities', async (req, res) => {

    try {

        const query = String(req.query.q || '').trim();

        if (query.length < 2) {
            return res.json([]);
        }

        const data = await novaPoshtaRequest(
            'getCities',
            {
                FindByString: query,
                Page: '1',
                Limit: '20'
            }
        );

        res.json(
            data.map(city => ({
                ref: city.Ref,
                name: city.Description,
                area: city.AreaDescription
            }))
        );

    } catch (error) {

        console.error('Помилка пошуку міста:', error);

        res.status(500).json({
            error: 'Не вдалося знайти міста'
        });
    }
});

// ==================================
// ПОШУК ВІДДІЛЕНЬ ТА ПОШТОМАТІВ
// ==================================

app.get('/api/np/warehouses', async (req, res) => {

    try {

        const cityRef = String(req.query.cityRef || '').trim();

        if (!cityRef) {
            return res.status(400).json({
                error: 'Не вибрано місто'
            });
        }

        const data = await novaPoshtaRequest(
            'getWarehouses',
            {
                CityRef: cityRef,
                Page: '1',
                Limit: '200'
            }
        );

        res.json(
            data.map(warehouse => ({
                ref: warehouse.Ref,
                name: warehouse.Description,
                number: warehouse.Number,
                type: warehouse.TypeOfWarehouse
            }))
        );

    } catch (error) {

        console.error('Помилка пошуку відділень:', error);

        res.status(500).json({
            error: 'Не вдалося завантажити відділення'
        });
    }
});

// ==================================
// ПРИЙМАННЯ ЗАМОВЛЕНЬ
// ==================================

app.post('/api/orders', async (req, res) => {

    try {

        const order = req.body;

        if (
            !order ||
            !order.phone ||
            !order.items ||
            !order.items.length
        ) {
            return res.status(400).json({
                error: 'Некоректне замовлення'
            });
        }

        const token = process.env.TELEGRAM_BOT_TOKEN;
        const chatId = process.env.TELEGRAM_CHAT_ID;

        if (!token || !chatId) {
            return res.status(500).json({
                error: 'Не налаштований Telegram'
            });
        }

        const message = [

            '🛍 НОВЕ ЗАМОВЛЕННЯ — DOMINO SHOP',

            '',

            `ПІБ: ${order.surname || ''} ${order.firstName || ''}`,

            `Телефон: ${order.phone}`,

            `Місто: ${order.city || ''}`,

            `Відділення: ${order.branch || ''}`,

            `Не телефонувати: ${order.noCall ? 'ТАК' : 'НІ'}`,

            order.comment
                ? `Коментар: ${order.comment}`
                : '',

            '',

            'ТОВАРИ:',

            ...order.items.map(item =>
                `• ${item.name}, ${item.color}, ${item.qty} шт. × ${item.price} грн`
            ),

            '',

            `💰 СУМА: ${order.total} грн`

        ].filter(Boolean).join('\n');

        const response = await fetch(
            `https://api.telegram.org/bot${token}/sendMessage`,
            {
                method: 'POST',

                headers: {
                    'Content-Type': 'application/json'
                },

                body: JSON.stringify({
                    chat_id: chatId,
                    text: message
                })
            }
        );

        const result = await response.json();

        if (!result.ok) {

            console.error('Telegram error:', result);

            return res.status(502).json({
                error: 'Telegram не прийняв повідомлення'
            });
        }

        res.json({
            success: true
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            error: 'Помилка сервера'
        });
    }
});

// ==================================
// ЗАПУСК СЕРВЕРА
// ==================================

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(
        `DOMINO SHOP запущено: http://localhost:${PORT}`
    );
});
