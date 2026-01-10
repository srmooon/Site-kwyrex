const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const planos = {
    semanal: { nome: 'Kwyrex Semanal', preco: 1999, precoCartao: 2099 },
    mensal: { nome: 'Kwyrex Mensal', preco: 4999, precoCartao: 5249 },
    trimestral: { nome: 'Kwyrex Trimestral', preco: 12999, precoCartao: 13649 },
    semestral: { nome: 'Kwyrex Semestral', preco: 22999, precoCartao: 24149 },
    anual: { nome: 'Kwyrex Anual', preco: 39999, precoCartao: 41999 }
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
        const { plano, metodo } = JSON.parse(event.body);

        if (!planos[plano]) {
            return { statusCode: 400, headers, body: JSON.stringify({ error: 'Plano inválido' }) };
        }

        const planoData = planos[plano];
        const isPix = metodo === 'pix';
        const paymentMethods = isPix ? ['pix'] : ['card'];
        const valor = isPix ? planoData.preco : planoData.precoCartao;

        const session = await stripe.checkout.sessions.create({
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
            success_url: `${process.env.URL || 'https://kwyrex.netlify.app'}/sucesso.html?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.URL || 'https://kwyrex.netlify.app'}/checkout.html`
        });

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
