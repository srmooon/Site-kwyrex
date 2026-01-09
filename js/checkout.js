const planos = {
    semanal: { nome: 'Semanal', preco: 'R$ 19,99' },
    mensal: { nome: 'Mensal', preco: 'R$ 49,99' },
    trimestral: { nome: 'Trimestral', preco: 'R$ 129,99' },
    semestral: { nome: 'Semestral', preco: 'R$ 229,99' },
    anual: { nome: 'Anual', preco: 'R$ 399,99' }
};

const selectPlano = document.getElementById('plano');
const planoNome = document.getElementById('planoNome');
const planoPreco = document.getElementById('planoPreco');
const btnComprar = document.getElementById('btnComprar');
const modal = document.getElementById('modalPagamento');
const fecharModal = document.getElementById('fecharModal');

const params = new URLSearchParams(window.location.search);
if (params.get('plano') && planos[params.get('plano')]) {
    selectPlano.value = params.get('plano');
}

function atualizarResumo() {
    const plano = planos[selectPlano.value];
    planoNome.textContent = plano.nome;
    planoPreco.textContent = plano.preco;
}

selectPlano.addEventListener('change', atualizarResumo);
atualizarResumo();

btnComprar.addEventListener('click', function() {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
});

fecharModal.addEventListener('click', function() {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
});

modal.addEventListener('click', function(e) {
    if (e.target === modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
});

async function processarPagamento(metodo) {
    const plano = selectPlano.value;
    const botoes = modal.querySelectorAll('button');
    botoes.forEach(btn => btn.disabled = true);

    try {
        const response = await fetch('/.netlify/functions/create-checkout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ plano, metodo })
        });

        const data = await response.json();

        if (data.url) {
            window.location.href = data.url;
        } else {
            alert('Erro ao processar pagamento: ' + (data.error || 'Tente novamente'));
            botoes.forEach(btn => btn.disabled = false);
        }
    } catch (error) {
        alert('Erro de conexão. Tente novamente.');
        botoes.forEach(btn => btn.disabled = false);
    }
}

document.getElementById('btnPix').addEventListener('click', () => processarPagamento('pix'));
document.getElementById('btnCartao').addEventListener('click', () => processarPagamento('card'));
