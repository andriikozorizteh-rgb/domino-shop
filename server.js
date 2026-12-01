require('dotenv').config();

const express = require('express');
const path = require('path');

const app = express();
app.use((req, res, next) => {
    console.log('ЗАПИТ:', req.method, req.url);
    next();
});
app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', 'https://andriikozorizteh-rgb.github.io');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        return res.sendStatus(204);
    }

    next();
});

app.use(express.json());
app.use(express.static(__dirname));

app.post('/api/orders', async (req, res) => {
    try {
        const order = req.body;

        if (!order || !order.phone || !order.items || !order.items.length) {
            return res.status(400).json({ error: 'Некоректне замовлення' });
        }

        const token = process.env.TELEGRAM_BOT_TOKEN;
        const chatId = process.env.TELEGRAM_CHAT_ID;

        if (!token || !chatId) {
            return res.status(500).json({ error: 'Не налаштований Telegram' });
        }

        const message = [
            '🛍 НОВЕ ЗАМОВЛЕННЯ — DOMINO SHOP',
            '',
            `ПІБ: ${order.surname || ''} ${order.firstName || ''}`,
            `Телефон: ${order.phone}`,
            `Місто: ${order.city || ''}`,
            `Відділення: ${order.branch || ''}`,
            `Не телефонувати: ${order.noCall ? 'ТАК' : 'НІ'}`,
            order.comment ? `Коментар: ${order.comment}` : '',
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
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    chat_id: chatId,
                    text: message
                })
            }
        );

        const result = await response.json();

        if (!result.ok) {
            console.error('Telegram error:', result);
            return res.status(502).json({ error: 'Telegram не прийняв повідомлення' });
        }

        res.json({ success: true });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Помилка сервера' });
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`DOMINO SHOP запущено: http://localhost:${PORT}`);
});
