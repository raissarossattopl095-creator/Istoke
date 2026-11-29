
const express = require('express');
const router = express.Router();

const Cliente = require('../models/Cliente');

const escaparRegex = (texto) => String(texto).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ==========================================
// LISTAR CLIENTES E PESQUISAR POR CPF
// ==========================================

router.get('/', async (req, res) => {
    try {
        const pesquisa = req.query.busca || '';

        const clientes = await Cliente.find({
            cpf: {
                $regex: escaparRegex(pesquisa),
                $options: 'i'
            }
        }).sort({ nome: 1 });

        res.render('clientes/listar', {
            clientes,
            pesquisa
        });

    } catch (erro) {
        console.error(erro);
        res.status(500).send('Erro ao listar clientes.');
    }
});

// ==========================================
// ABRIR FORMULÁRIO DE CADASTRO
// ==========================================

router.get('/novo', (req, res) => {
    res.render('clientes/formulario');
});

// ==========================================
// CADASTRAR CLIENTE
// ==========================================

router.post('/cadastrar', async (req, res) => {
    try {
        const {
            nome,
            cpf,
            telefone,
            email,
            ativo
        } = req.body;

        await Cliente.create({
            nome,
            cpf,
            telefone,
            email: email || undefined,
            ativo: ativo === 'true'
        });

        res.redirect('/clientes');

    } catch (erro) {
        console.error(erro);
        res.status(400).send(
            'Erro ao cadastrar cliente. Verifique se o CPF já está cadastrado.'
        );
    }
});

// ==========================================
// ABRIR FORMULÁRIO DE EDIÇÃO
// ==========================================

router.get('/editar/:id', async (req, res) => {
    try {
        const cliente = await Cliente.findById(req.params.id);

        if (!cliente) {
            return res.status(404).send('Cliente não encontrado.');
        }

        res.render('clientes/editar', {
            cliente
        });

    } catch (erro) {
        console.error(erro);
        res.status(400).send('Erro ao encontrar cliente.');
    }
});

// ==========================================
// SALVAR EDIÇÃO DO CLIENTE
// ==========================================

router.post('/editar/:id', async (req, res) => {
    try {
        const {
            nome,
            cpf,
            telefone,
            email,
            ativo
        } = req.body;

        const cliente = await Cliente.findByIdAndUpdate(
            req.params.id,
            {
                nome,
                cpf,
                telefone,
                email: email || undefined,
                ativo: ativo === 'true'
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!cliente) {
            return res.status(404).send('Cliente não encontrado.');
        }

        res.redirect('/clientes');

    } catch (erro) {
        console.error(erro);
        res.status(400).send(
            'Erro ao atualizar cliente. Verifique os dados e o CPF.'
        );
    }
});

// ==========================================
// EXCLUIR CLIENTE
// ==========================================

router.post('/excluir/:id', async (req, res) => {
    try {
        const cliente = await Cliente.findByIdAndDelete(req.params.id);

        if (!cliente) {
            return res.status(404).send('Cliente não encontrado.');
        }

        res.redirect('/clientes');

    } catch (erro) {
        console.error(erro);
        res.status(400).send('Erro ao excluir cliente.');
    }
});

module.exports = router;
