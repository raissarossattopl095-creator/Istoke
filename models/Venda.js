
const mongoose = require('mongoose');

const VendaSchema = new mongoose.Schema({

    cliente: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Cliente',
        required: true
    },

    produto: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Produto',
        required: true
    },

    quantidade: {
        type: Number,
        required: true,
        min: 1
    },

    valorTotal: {
        type: Number,
        required: true,
        min: 0
    },

    dataVenda: {
        type: Date,
        default: Date.now
    }

});

module.exports = mongoose.model('Venda', VendaSchema);
