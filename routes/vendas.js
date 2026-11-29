
const express = require('express');
const router = express.Router();

const Venda = require('../models/Venda');
const Produto = require('../models/Produto');
const Cliente = require('../models/Cliente');

// LISTAR VENDAS
router.get('/', async (req, res) => {
    try {
        const pesquisa = req.query.busca || '';

        const vendas = await Venda.find()
            .populate('cliente')
            .populate('produto')
            .sort({ dataVenda: -1 });

        // Sem pesquisa, mostra todas as vendas (inclusive de clientes removidos)
        const vendasFiltradas = pesquisa
            ? vendas.filter(venda =>
                venda.cliente &&
                venda.cliente.nome.toLowerCase().includes(pesquisa.toLowerCase())
            )
            : vendas;

        const totalValor = vendasFiltradas.reduce(
            (soma, venda) => soma + (venda.valorTotal || 0),
            0
        );

        res.render('vendas/listar', {
            vendas: vendasFiltradas,
            pesquisa,
            totalValor
        });

    } catch (erro) {
        console.error(erro);
        res.status(500).send('Erro ao listar vendas.');
    }
});

// ABRIR FORMULÁRIO
router.get('/novo', async (req, res) => {
    try {
        const clientes = await Cliente.find({ ativo: true }).sort({ nome: 1 });
        const produtos = await Produto.find({ ativo: true }).sort({ nome: 1 });

        res.render('vendas/formulario', { clientes, produtos });

    } catch (erro) {
        console.error(erro);
        res.status(500).send('Erro ao abrir formulário.');
    }
});

// CADASTRAR VENDA
router.post('/cadastrar', async (req, res) => {
    let estoqueBaixado = false;

    try {
        const { cliente, produto, quantidade } = req.body;
        const qtd = Number(quantidade);

        if (!Number.isInteger(qtd) || qtd < 1) {
            return res.status(400).send('Quantidade inválida.');
        }

        const clienteEncontrado = await Cliente.findOne({
            _id: cliente,
            ativo: true
        });

        if (!clienteEncontrado) {
            return res.status(400).send('Cliente inválido.');
        }

        const produtoEncontrado = await Produto.findOne({
            _id: produto,
            ativo: true
        });

        if (!produtoEncontrado) {
            return res.status(400).send('Produto inválido.');
        }

        const atualizado = await Produto.findOneAndUpdate(
            {
                _id: produto,
                ativo: true,
                quantidade: { $gte: qtd }
            },
            { $inc: { quantidade: -qtd } },
            { new: true }
        );

        if (!atualizado) {
            return res.status(400).send('Estoque insuficiente.');
        }

        estoqueBaixado = true;

        const valorTotal = Number(
            (produtoEncontrado.preco * qtd).toFixed(2)
        );

        await Venda.create({
            cliente,
            produto,
            quantidade: qtd,
            valorTotal,
            dataVenda: new Date()
        });

        res.redirect('/vendas');

    } catch (erro) {
        console.error(erro);

        if (estoqueBaixado) {
            await Produto.updateOne(
                { _id: req.body.produto },
                { $inc: { quantidade: Number(req.body.quantidade) } }
            );
        }

        res.status(400).send('Erro ao cadastrar venda.');
    }
});

// ABRIR EDIÇÃO
router.get('/editar/:id', async (req, res) => {
    try {
        const venda = await Venda.findById(req.params.id);

        if (!venda) {
            return res.status(404).send('Venda não encontrada.');
        }

        const clientes = await Cliente.find().sort({ nome: 1 });
        const produtos = await Produto.find().sort({ nome: 1 });

        res.render('vendas/editar', {
            venda,
            clientes,
            produtos
        });

    } catch (erro) {
        console.error(erro);
        res.status(400).send('Erro ao abrir edição.');
    }
});

// SALVAR EDIÇÃO
router.post('/editar/:id', async (req, res) => {
    let estoqueAntigoDevolvido = false;
    let novaBaixaRealizada = false;

    try {
        const { cliente, produto, quantidade } = req.body;
        const qtd = Number(quantidade);

        if (!Number.isInteger(qtd) || qtd < 1) {
            return res.status(400).send('Quantidade inválida.');
        }

        const venda = await Venda.findById(req.params.id);

        if (!venda) {
            return res.status(404).send('Venda não encontrada.');
        }

        const clienteEncontrado = await Cliente.findById(cliente);
        const produtoEncontrado = await Produto.findOne({
            _id: produto,
            ativo: true
        });

        if (!clienteEncontrado || !clienteEncontrado.ativo || !produtoEncontrado) {
            return res.status(400).send('Cliente ou produto inválido.');
        }

        // Devolve a quantidade da venda anterior
        await Produto.updateOne(
            { _id: venda.produto },
            { $inc: { quantidade: venda.quantidade } }
        );

        estoqueAntigoDevolvido = true;

        // Baixa a nova quantidade
        const atualizado = await Produto.findOneAndUpdate(
            {
                _id: produto,
                ativo: true,
                quantidade: { $gte: qtd }
            },
            { $inc: { quantidade: -qtd } },
            { new: true }
        );

        if (!atualizado) {
            await Produto.updateOne(
                { _id: venda.produto },
                { $inc: { quantidade: venda.quantidade } }
            );

            estoqueAntigoDevolvido = false;

            return res.status(400).send('Estoque insuficiente.');
        }

        novaBaixaRealizada = true;

        const valorTotal = Number(
            (produtoEncontrado.preco * qtd).toFixed(2)
        );

        venda.cliente = cliente;
        venda.produto = produto;
        venda.quantidade = qtd;
        venda.valorTotal = valorTotal;

        await venda.save();

        res.redirect('/vendas');

    } catch (erro) {
        console.error(erro);

        if (novaBaixaRealizada) {
            await Produto.updateOne(
                { _id: req.body.produto },
                { $inc: { quantidade: Number(req.body.quantidade) } }
            );
        }

        if (estoqueAntigoDevolvido) {
            const vendaOriginal = await Venda.findById(req.params.id);

            if (vendaOriginal) {
                await Produto.updateOne(
                    { _id: vendaOriginal.produto },
                    { $inc: { quantidade: vendaOriginal.quantidade } }
                );
            }
        }

        res.status(400).send('Erro ao atualizar venda.');
    }
});

// EXCLUIR VENDA
router.post('/excluir/:id', async (req, res) => {
    try {
        const venda = await Venda.findById(req.params.id);

        if (!venda) {
            return res.status(404).send('Venda não encontrada.');
        }

        if (venda.produto) {
            await Produto.findByIdAndUpdate(
                venda.produto,
                { $inc: { quantidade: venda.quantidade } }
            );
        }

        await Venda.findByIdAndDelete(req.params.id);

        res.redirect('/vendas');

    } catch (erro) {
        console.error(erro);
        res.status(400).send('Erro ao excluir venda.');
    }
});

module.exports = router;
