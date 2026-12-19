# Como voltar para a 3.2.1 (se a 3.3.0 der problema)

A versão estável anterior está guardada na etiqueta `v3.2.1-estavel`. Para o dono pedir: **"VOLTAR PARA 3.2.1"**.

Na pasta do app, em um terminal:

```powershell
git checkout main
git reset --hard v3.2.1-estavel
git push --force-with-lease origin main
```

- O GitHub Pages republica sozinho em cerca de 1 minuto. Os computadores mostram "Nova versão disponível"; basta tocar em **Atualizar**.
- A contagem guardada em cada computador e na nuvem **não é mexida**: a 3.2.1 lê tudo normalmente.
- As regras novas do Firestore (3.3.0) **podem continuar publicadas**: a 3.2.1 não usa as coleções novas e as regras antigas continuam aceitas.
- Para conferir: abrir o endereço do app e ver no rodapé **Versão 3.2.1**.
