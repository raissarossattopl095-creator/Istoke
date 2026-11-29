
const express = require('express');
const router = express.Router();

const Produto = require('../models/Produto');

const escaparRegex = (texto) => String(texto).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ==========================================
// LISTAR PRODUTOS E PESQUISAR
// ==========================================

router.get('/', async (req, res) => {
    try {
        const pesquisa = req.query.busca || '';
        const filtro = req.query.filtro === 'baixo' ? 'baixo' : 'todos';
        const limite = req.app.locals.estoqueMinimo;
        const termo = escaparRegex(pesquisa);

        const condicoes = {
            $or: [
                { nome: { $regex: termo, $options: 'i' } },
                { codigo: { $regex: termo, $options: 'i' } }
            ]
        };

        // Filtro de estoque baixo: apenas produtos ativos abaixo do mínimo
        if (filtro === 'baixo') {
            condicoes.ativo = true;
            condicoes.quantidade = { $lte: limite };
        }

        const [produtos, totalBaixo] = await Promise.all([
            Produto.find(condicoes).sort({ nome: 1 }),
            Produto.countDocuments({ ativo: true, quantidade: { $lte: limite } })
        ]);

        res.render('produtos/listar', {
            produtos,
            pesquisa,
            filtro,
            limite,
            totalBaixo
        });

    } catch (erro) {
        console.error(erro);
        res.status(500).send('Erro ao listar produtos.');
    }
});

// ==========================================
// ABRIR FORMULÁRIO DE CADASTRO
// ==========================================

router.get('/novo', (req, res) => {
    res.render('produtos/formulario');
});

// ==========================================
// CADASTRAR PRODUTO
// ==========================================

router.post('/cadastrar', async (req, res) => {
    try {
        const {
            nome,
            codigo,
            quantidade,
            preco,
            ativo
        } = req.body;

        await Produto.create({
            nome,
            codigo,
            quantidade: Number(quantidade),
            preco: Number(preco),
            ativo: ativo === 'true'
        });

        res.redirect('/produtos');

    } catch (erro) {
        console.error(erro);
        res.status(400).send(
            'Erro ao cadastrar produto. Verifique os dados e se o código já existe.'
        );
    }
});

// ==========================================
// ABRIR FORMULÁRIO DE EDIÇÃO
// ==========================================

router.get('/editar/:id', async (req, res) => {
    try {
        const produto = await Produto.findById(req.params.id);

        if (!produto) {
            return res.status(404).send('Produto não encontrado.');
        }

        res.render('produtos/editar', {
            produto
        });

    } catch (erro) {
        console.error(erro);
        res.status(400).send('Erro ao encontrar produto.');
    }
});

// ==========================================
// SALVAR ALTERAÇÕES DO PRODUTO
// ==========================================

router.post('/editar/:id', async (req, res) => {
    try {
        const {
            nome,
            codigo,
            quantidade,
            preco,
            ativo
        } = req.body;

        const produto = await Produto.findByIdAndUpdate(
            req.params.id,
            {
                nome,
                codigo,
                quantidade: Number(quantidade),
                preco: Number(preco),
                ativo: ativo === 'true'
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!produto) {
            return res.status(404).send('Produto não encontrado.');
        }

        res.redirect('/produtos');

    } catch (erro) {
        console.error(erro);
        res.status(400).send(
            'Erro ao atualizar produto. Verifique os dados e o código.'
        );
    }
});

// ==========================================
// EXCLUIR PRODUTO
// ==========================================

router.post('/excluir/:id', async (req, res) => {
    try {
        const produto = await Produto.findByIdAndDelete(req.params.id);

        if (!produto) {
            return res.status(404).send('Produto não encontrado.');
        }

        res.redirect('/produtos');

    } catch (erro) {
        console.error(erro);
        res.status(400).send('Erro ao excluir produto.');
    }
});

// ==========================================
// EXPORTAR ROTAS
// ==========================================

module.exports = router;
