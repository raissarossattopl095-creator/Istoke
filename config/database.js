
const mongoose = require('mongoose');

async function conectarBanco() {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error('MONGO_URI não encontrada no arquivo .env');
        }

        await mongoose.connect(process.env.MONGO_URI);

        console.log('MongoDB conectado com sucesso!');

    } catch (erro) {
        console.log('Erro ao conectar ao MongoDB:', erro.message);
        throw erro;
    }
}

module.exports = conectarBanco;
