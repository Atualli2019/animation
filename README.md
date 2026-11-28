# animation

Animação 3D low poly de um jato decolando e atirando ao pôr do sol (10 s, 1280×720, 30 fps, sem áudio).
A cena é desenhada com um mini-renderizador 3D próprio em Canvas (sem Three.js nem outras bibliotecas);
o Playwright avança a animação quadro a quadro e o ffmpeg monta o MP4.

## O que instalar (uma vez)

1. **Node.js** (versão LTS): https://nodejs.org
2. **ffmpeg**, disponível no PATH:
   - Windows: `winget install ffmpeg`
   - Mac: `brew install ffmpeg`
   - Linux: `sudo apt install ffmpeg`
3. Dentro desta pasta:

```
npm install
npx playwright install chromium
```

## Como usar

| Comando | O que faz |
|---|---|
| `npm run ver` | Abre a animação ao vivo no navegador (prévia rápida, qualidade menor) |
| `npm run quadros` | Salva 6 quadros de amostra em `saida/` para conferir o visual |
| `npm run render` | Gera o vídeo `saida/aviao.mp4` |

Opções por variável de ambiente:

- `AMOSTRAS=3 npm run render`: menos amostras de desfoque de movimento, renderiza mais rápido (padrão: 6).
- `CHROME_PATH=/caminho/do/chrome npm run render`: usa um Chrome já instalado em vez do baixado pelo Playwright.

Em um computador comum o render leva cerca de 1 minuto.

## Onde mexer

Tudo está em `index.html`:

- **Duração e formato:** constantes `W`, `H`, `FPS`, `DUR` no começo do script.
- **Câmeras (cortes):** função `cameraAt(t)`.
- **Voo do avião:** tabela de simulação (`SIM`) e função `rollAt`.
- **Tiros:** constantes `FIRE0`, `FIRE1`, `RATE` e função `tracerItems`.
- **Cores do pôr do sol:** `drawBackground`, `HAZE` e `SUN`.
- **Avião:** bloco `buildPlane`.

## Áudio (próxima etapa)

O vídeo sai sem áudio. Para juntar narração, música e efeitos depois, sem refazer a imagem:

```
ffmpeg -i saida/aviao.mp4 -i trilha.wav -map 0:v -map 1:a -c:v copy -shortest saida/aviao_com_audio.mp4
```
