# Como voltar para a 3.1.0 (se a 3.2.0 der problema)

A versão estável anterior está guardada na etiqueta `v3.1.0-estavel` (commit `ab9ba2c`, build `aaa4da1`). Para o dono pedir: **"VOLTAR PARA 3.1.0"**.

Na pasta do app, em um terminal:

```powershell
git checkout main
git reset --hard v3.1.0-estavel
git push --force-with-lease origin main
```

- O GitHub Pages republica sozinho em cerca de 1 minuto.
- Os computadores percebem a diferença e aparecem com "Nova versão disponível"; basta tocar em **Atualizar** (ou fechar e abrir o app com internet).
- A contagem guardada em cada computador e na nuvem **não é mexida**: a 3.1.0 lê tudo normalmente. As regras do Firestore não mudaram na 3.2.0, então não há nada a republicar no console.
- Para conferir: abrir o endereço do app e ver no rodapé **Versão 3.1.0 (aaa4da1)**.
