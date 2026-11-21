

const mongoose = require('mongoose');

const produtoSchema = new mongoose.Schema({
    nome: {
        type: String,
        required: true
    },

    codigo: {
        type: String,
        required: true,
        unique: true
    },

    quantidade: {
        type: Number,
        required: true,
        min: 0
    },

    preco: {
        type: Number,
        required: true,
        min: 0
    },

    ativo: {
        type: Boolean,
        default: true
    }

}, {
    timestamps: true
});

module.exports = mongoose.model('Produto', produtoSchema);
