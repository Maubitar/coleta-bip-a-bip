// Logo oficial Pet's Go. O arquivo original é logo-petsgo.png; o do cabeçalho é a mesma arte,
// só redimensionada e com a margem azul vazia aparada (nada redesenhado, esticado ou recolorido).
function colocar(seletor, arquivo) {
  document.querySelectorAll(seletor).forEach((el) => {
    const img = new Image();
    img.className = 'logo';
    img.alt = "Pet's Go";
    img.src = arquivo;
    el.prepend(img);
    el.classList.add('com-logo');
  });
}
colocar('.topbar .brand', 'icons/logo-cabecalho.png');
colocar('.so-imprimir', 'icons/logo-cabecalho.png');
