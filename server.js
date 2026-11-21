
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

// ==========================================
// IMPORTAÇÃO DAS ROTAS
// ==========================================

const produtosRoutes = require('./routes/produtos');
const clientesRoutes = require('./routes/clientes');
const vendasRoutes = require('./routes/vendas');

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

app.get('/dashboard', (req, res) => {
    res.send('Bem-vindo ao Istoke!');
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
