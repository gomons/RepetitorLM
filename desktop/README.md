# RepetitorLM for macOS

Open RepetitorLM.app on an Apple Silicon Mac. On first launch, choose **Download model** to fetch the 7.0 GB Gemma 4 12B GGUF from Hugging Face. The app verifies the download before installing it. You can cancel the download and start it again later.

The app includes Electron and llama.cpp and runs inference locally. The model lives in `~/.repetitorlm/models`. Workspace data, the dictionary, preferences, and cached answers live in `~/.repetitorlm/profile`.

## Choose an inference engine

In Settings, select **Built-in** to use the bundled llama.cpp engine or
**Ollama** to use Ollama on this Mac. The Ollama setup screen checks the
required version and model and shows commands when setup is incomplete.
You can also select Ollama on first launch before downloading the built-in
model. Both options run on the same Mac and share the app's dictionary and
workspace. Answers are cached separately for each engine.

## Build on macOS

From the repository root, run:

```sh
npm --prefix desktop ci
npm --prefix desktop run build
```

The resulting app is at `desktop/dist/RepetitorLM-darwin-arm64/RepetitorLM.app`. Build dependencies are used only to assemble the app. This local build has no Developer ID signature or notarization ticket.

See the [model card](https://huggingface.co/google/gemma-4-12B-it-qat-q4_0-gguf) for Gemma 4 model information and license.

## GitHub Actions

A push to `main` builds and publishes a ZIP for Apple Silicon in
[GitHub Releases](https://github.com/gomons/RepetitorLM/releases). Versioning starts at
`0.2.0`. Each additional first-parent commit on `main` increments the patch version. A push containing several commits releases
the version of the pushed tip.
