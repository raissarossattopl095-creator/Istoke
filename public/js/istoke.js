// Menu lateral responsivo
(function () {
    var menu = document.getElementById('istMenu');
    var overlay = document.getElementById('istOverlay');
    var botao = document.getElementById('istMenuBtn');
    if (!menu || !botao) return;

    function alternar(abrir) {
        menu.classList.toggle('aberto', abrir);
        overlay.classList.toggle('aberto', abrir);
    }
    botao.addEventListener('click', function () { alternar(!menu.classList.contains('aberto')); });
    overlay.addEventListener('click', function () { alternar(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') alternar(false); });
})();

// Máscara de CPF (campos com data-mascara="cpf")
document.querySelectorAll('[data-mascara="cpf"]').forEach(function (campo) {
    campo.addEventListener('input', function () {
        var v = campo.value.replace(/\D/g, '').slice(0, 11);
        v = v.replace(/(\d{3})(\d)/, '$1.$2')
             .replace(/(\d{3})(\d)/, '$1.$2')
             .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
        campo.value = v;
    });
});
