const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const DISCORD_WEBHOOK = 'https://discord.com/api/webhooks/1459393001284435979/NCHemgTcbTjPKlfz1blG_xwEzMKRDv3ngnzO5YkAtQEb21beobL3vCoCVe2BMoDiKa5g';

exports.handler = async (event) => {
    if (event.httpMethod !== 'POST') {
        return { statusCode: 405, body: 'Method not allowed' };
    }

    const sig = event.headers['stripe-signature'];
    let stripeEvent;

    try {
        stripeEvent = stripe.webhooks.constructEvent(
            event.body,
            sig,
            process.env.STRIPE_WEBHOOK_SECRET
        );
    } catch (err) {
        console.error('Webhook signature verification failed:', err.message);
        return { statusCode: 400, body: `Webhook Error: ${err.message}` };
    }

    if (stripeEvent.type === 'checkout.session.completed') {
        const session = stripeEvent.data.object;

        const embed = {
            title: '💰 Nova Venda!',
            color: 0xec4899,
            fields: [
                { name: '📦 Produto', value: session.line_items?.data?.[0]?.description || 'Kwyrex', inline: true },
                { name: '💵 Valor', value: `R$ ${(session.amount_total / 100).toFixed(2)}`, inline: true },
                { name: '💳 Método', value: session.payment_method_types?.[0] === 'pix' ? 'PIX' : 'Cartão', inline: true },
                { name: '📧 Email', value: session.customer_details?.email || 'N/A', inline: false },
                { name: '🆔 ID', value: session.id, inline: false }
            ],
            timestamp: new Date().toISOString(),
            footer: { text: '⚡ Kwyrex' }
        };

        await fetch(DISCORD_WEBHOOK, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ embeds: [embed] })
        });
    }

    return { statusCode: 200, body: JSON.stringify({ received: true }) };
};
