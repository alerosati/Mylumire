# Mylumire

Implement exactly the screenshot and nothing else

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/6c1a79b6-0259-46ea-9e48-6b673735edd1).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Narração em português brasileiro

Os MP3 em `public/voices/v1` foram sintetizados localmente com [Kokoro‑82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0), vozes pf_dora e pm_alex, usando [Kokoro ONNX v1.0 int8](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0), kokoro-onnx 0.6.1 e lameenc 1.9.0. O aplicativo carrega os áudios por demanda. O modelo não integra o pacote web.

Ao editar os textos de comments.ts, style.ts ou demo-data.ts, regenere os clipes correspondentes nas duas vozes e versione o caminho em MirrorDetails.tsx. Cada voz inclui dez resumos, dez orientações completas, quatro alternativas de cabelo, quatro pontos de exemplo e a introdução do exemplo. Use apenas textos públicos e genéricos para gerar os arquivos. Outros idiomas, falhas de reprodução e textos dinâmicos usam a síntese do navegador quando disponível.
