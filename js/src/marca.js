// Logo oficial Pets Go: basta colocar o arquivo logo-petsgo.png na pasta do app (ao lado do
// index.html). Sem ele, o cabeçalho mostra o selo "PG" nas cores da marca.
const img = new Image();
img.onload = () => {
  document.querySelectorAll('.topbar .brand, .so-imprimir').forEach((el) => {
    const logo = img.cloneNode();
    logo.className = 'logo';
    el.prepend(logo);
    el.classList.add('com-logo');
  });
};
img.alt = "Pet's Go";
img.src = 'logo-petsgo.png';
