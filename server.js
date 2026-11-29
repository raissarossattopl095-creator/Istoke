
require('dotenv').config();

const dns = require('node:dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

const express = require('express');
const conectarBanco = require('./config/database');

const app = express();

// ==========================================
// CONFIGURAÇÕES DO EXPRESS
// ==========================================

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.set('view engine', 'ejs');
app.set('views', './views');

app.use(express.static('public'));

// Funções e valores disponíveis em todas as telas (EJS)
app.locals.estoqueMinimo = Number(process.env.ESTOQUE_MINIMO) || 5;

app.locals.moeda = (valor) =>
    Number(valor || 0).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    });

app.locals.dataBR = (data) =>
    data ? new Date(data).toLocaleDateString('pt-BR') : '-';

// ==========================================
// IMPORTAÇÃO DAS ROTAS
// ==========================================

const produtosRoutes = require('./routes/produtos');
const clientesRoutes = require('./routes/clientes');
const vendasRoutes = require('./routes/vendas');

const Produto = require('./models/Produto');
const Cliente = require('./models/Cliente');
const Venda = require('./models/Venda');

// ==========================================
// UTILIZAÇÃO DAS ROTAS
// ==========================================

app.use('/produtos', produtosRoutes);
app.use('/clientes', clientesRoutes);
app.use('/vendas', vendasRoutes);

// ==========================================
// PÁGINA INICIAL
// ==========================================

app.get('/', (req, res) => {
    res.redirect('/dashboard');
});

// ==========================================
// DASHBOARD
// ==========================================

app.get('/dashboard', async (req, res) => {
    try {
        const limite = app.locals.estoqueMinimo;
        const agora = new Date();
        const inicioMes = new Date(agora.getFullYear(), agora.getMonth(), 1);
        const inicioSeisMeses = new Date(agora.getFullYear(), agora.getMonth() - 5, 1);

        const [
            totalProdutos,
            produtosAtivos,
            totalClientes,
            clientesAtivos,
            totalVendas,
            faturamentoTotal,
            faturamentoMes,
            produtosEstoqueBaixo,
            ultimasVendas,
            vendasPeriodo
        ] = await Promise.all([
            Produto.countDocuments(),
            Produto.countDocuments({ ativo: true }),
            Cliente.countDocuments(),
            Cliente.countDocuments({ ativo: true }),
            Venda.countDocuments(),
            Venda.aggregate([{ $group: { _id: null, total: { $sum: '$valorTotal' } } }]),
            Venda.aggregate([
                { $match: { dataVenda: { $gte: inicioMes } } },
                { $group: { _id: null, total: { $sum: '$valorTotal' } } }
            ]),
            Produto.find({ ativo: true, quantidade: { $lte: limite } })
                .sort({ quantidade: 1, nome: 1 })
                .limit(8),
            Venda.find()
                .populate('cliente')
                .populate('produto')
                .sort({ dataVenda: -1 })
                .limit(6),
            Venda.find({ dataVenda: { $gte: inicioSeisMeses } }).select('valorTotal dataVenda')
        ]);

        const totalEstoqueBaixo = await Produto.countDocuments({
            ativo: true,
            quantidade: { $lte: limite }
        });

        // Faturamento dos últimos 6 meses
        const meses = [];
        for (let i = 5; i >= 0; i--) {
            const ref = new Date(agora.getFullYear(), agora.getMonth() - i, 1);
            meses.push({
                chave: ref.getFullYear() + '-' + ref.getMonth(),
                rotulo: ref.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
                total: 0
            });
        }

        vendasPeriodo.forEach(venda => {
            const d = new Date(venda.dataVenda);
            const mes = meses.find(m => m.chave === d.getFullYear() + '-' + d.getMonth());
            if (mes) mes.total += venda.valorTotal;
        });

        const maiorMes = Math.max(...meses.map(m => m.total), 1);

        res.render('dashboard', {
            totalProdutos,
            produtosAtivos,
            totalClientes,
            clientesAtivos,
            totalVendas,
            faturamentoTotal: faturamentoTotal[0] ? faturamentoTotal[0].total : 0,
            faturamentoMes: faturamentoMes[0] ? faturamentoMes[0].total : 0,
            produtosEstoqueBaixo,
            totalEstoqueBaixo,
            ultimasVendas,
            meses,
            maiorMes
        });

    } catch (erro) {
        console.error(erro);
        res.status(500).send('Erro ao carregar o dashboard.');
    }
});

// ==========================================
// INICIALIZAÇÃO DO SERVIDOR
// ==========================================

const PORT = process.env.PORT || 3000;

async function iniciarServidor() {
    try {
        await conectarBanco();

        app.listen(PORT, () => {
            console.log('================================');
            console.log('ISTOKE iniciado com sucesso!');
            console.log(`Servidor rodando na porta ${PORT}`);
            console.log('================================');
        });

    } catch (erro) {
        console.log(
            'Não foi possível iniciar o Istoke:',
            erro.message
        );

        process.exit(1);
    }
}

iniciarServidor();
