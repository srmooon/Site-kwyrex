const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const DISCORD_WEBHOOK = 'https://discord.com/api/webhooks/1459393001284435979/NCHemgTcbTjPKlfz1blG_xwEzMKRDv3ngnzO5YkAtQEb21beobL3vCoCVe2BMoDiKa5g';

const planos = {
    mensal: { nome: 'Kwyrex Mensal', preco: 999, precoCartao: 1049 },
    trimestral: { nome: 'Kwyrex Trimestral', preco: 2499, precoCartao: 2624 },
    semestral: { nome: 'Kwyrex Semestral', preco: 4499, precoCartao: 4724 },
    anual: { nome: 'Kwyrex Anual', preco: 7999, precoCartao: 8399 }
};

exports.handler = async (event) => {
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    if (event.httpMethod !== 'POST') {
        return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
    }

    try {
        const { plano, metodo, cupom } = JSON.parse(event.body);

        if (!planos[plano]) {
            return { statusCode: 400, headers, body: JSON.stringify({ error: 'Plano inválido' }) };
        }

        const planoData = planos[plano];
        const isPix = metodo === 'pix';
        const paymentMethods = isPix ? ['pix'] : ['card'];
        const valor = isPix ? planoData.preco : planoData.precoCartao;

        const sessionConfig = {
            payment_method_types: paymentMethods,
            line_items: [{
                price_data: {
                    currency: 'brl',
                    product_data: {
                        name: planoData.nome,
                        description: `Assinatura ${planoData.nome} - Kwyrex Bot de Vendas`
                    },
                    unit_amount: valor
                },
                quantity: 1
            }],
            mode: 'payment',
            allow_promotion_codes: true,
            success_url: `${process.env.URL || 'https://kwyrex.netlify.app'}/sucesso.html?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.URL || 'https://kwyrex.netlify.app'}/checkout.html`
        };

        if (cupom) {
            try {
                const promotionCodes = await stripe.promotionCodes.list({ code: cupom, active: true });
                if (promotionCodes.data.length > 0) {
                    sessionConfig.discounts = [{ promotion_code: promotionCodes.data[0].id }];
                    delete sessionConfig.allow_promotion_codes;
                }
            } catch (e) {}
        }

        const session = await stripe.checkout.sessions.create(sessionConfig);

        await fetch(DISCORD_WEBHOOK, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                embeds: [{
                    title: '🛒 Novo Checkout Iniciado',
                    color: 0xfbbf24,
                    fields: [
                        { name: '📦 Plano', value: planoData.nome, inline: true },
                        { name: '💵 Valor', value: `R$ ${(valor / 100).toFixed(2)}`, inline: true },
                        { name: '💳 Método', value: isPix ? 'PIX' : 'Cartão', inline: true }
                    ],
                    timestamp: new Date().toISOString(),
                    footer: { text: '⚡ Kwyrex - Aguardando pagamento...' }
                }]
            })
        }).catch(e => console.error('Discord webhook error:', e));

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({ url: session.url })
        };
    } catch (error) {
        console.error('Stripe error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ error: error.message })
        };
    }
};
