# RepetitorLM

A local AI language tutor. Translate text in a style you
choose, ask about its grammar, and click any word in the translation to
see its meaning in context. Save words, forms, and expressions to a personal
dictionary and export them as CSV.

![English original, casual Spanish translation, and a focused grammar explanation](docs/workspace.png)

## macOS app

Download the Apple Silicon ZIP from [GitHub Releases](https://github.com/gomons/RepetitorLM/releases),
unzip it, and move RepetitorLM.app to Applications. On first launch, the app
asks before downloading the 7.0 GB model. The app includes its own inference
engine and works offline once the model is installed. This build is not
notarized by Apple.

## Browser quick start

You need Python 3.9+, Ollama 0.31.0+, and a modern browser with
`Intl.Segmenter` support. The default model,
[Gemma 4 12B](https://ollama.com/library/gemma4:12b-it-qat), is about
7.2 GB on disk and needs enough memory to run. The first request can take
longer while Ollama loads it.

1. Install Ollama for your system:

   | System | Command |
   | --- | --- |
   | Windows (PowerShell) | `winget install --exact --id Ollama.Ollama` |
   | Linux | `curl -fsSL https://ollama.com/install.sh \| sh` |
   | macOS (Homebrew) | `brew install ollama` |

   The [official macOS app](https://ollama.com/download/mac) is also available.
   Open the desktop app, or run `ollama serve` in a separate terminal if
   Ollama is not already running.

2. Download the default model:

   ```sh
   ollama pull gemma4:12b-it-qat
   ```

3. From the repository root, start RepetitorLM:

   ```sh
   python3 web/server.py
   ```

   On Windows, `py -3 web/server.py` also works. Keep the terminal open
   while using the app.

4. Open [RepetitorLM](http://127.0.0.1:8766). The interface starts in Russian
   on a fresh profile. To follow the example below, open **Настройки →
   Язык приложения → English**.

If Ollama is stopped, too old, or missing a configured model, the browser
shows setup instructions. Reload the page after following them. Normal use
requires no API key, Node.js, frontend build, or Docker.

## Try it

1. Paste this into **Original**:

   > We were about to cancel the trip, but we changed our minds at the last minute.

2. Select **Spanish**, enter `Casual, natural Spanish, as if telling a friend
   what happened.` in **Style**, and click the translate icon. Choosing the
   same language as the source instead requests a rewrite.
3. Enter `Tenses only` in **Grammar focus** to ask about the verb forms, or
   leave it empty for a general analysis. Each submission adds a separate
   analysis under the translation.
4. Click `último` in the translation to see the word and the expression
   `en el último minuto`. Use **+** to save either entry, then open
   **My words** to search, edit, tag, or export the filtered dictionary.

![Word lookup for último with a separate card for en el último minuto](docs/word-lookup.png)

## Storage and model settings

Translations and analyses stay in the workspace until you close them.
Submitting the same text, target language, and style reuses the existing
completed translation and keeps its analyses.

The browser stores your workspace, dictionary, and model response cache
locally in this browser profile. **Settings → Clear cache** clears model
responses while keeping the workspace and dictionary. To regenerate a
translation after clearing the cache, close its card and submit it again.

To change models, install the desired tag with Ollama and edit
[`web/static/config.json`](web/static/config.json). Set `defaults.model`
for the app or `tasks.<task>.request.model` for one task, then reload
the page. Task options merge with the defaults.

RepetitorLM listens on loopback, and model requests go to local Ollama
at `127.0.0.1:11434`. The model can mistranslate, misidentify languages,
or give incorrect grammar explanations. Verify important details against
a reliable reference.

## Troubleshooting

- **Page does not open:** keep `python3 web/server.py` running and open
  [the local address](http://127.0.0.1:8766).
- **Connection refused or HTTP 502:** start Ollama and reload the page.
- **Ollama is out of date:** update it using the same method you installed
  it with. If you use the desktop app, quit and reopen it after updating.
  If you use `ollama serve`, restart that process.
- **Model is missing or slow:** run `ollama list` to see installed tags.
  Install the configured tag or choose a smaller one in the config.

## Development

The Python server lives in [`web/server.py`](web/server.py). Browser code
and prompts are in [`web/static/`](web/static/). The local
[debug page](http://127.0.0.1:8766/debug) shows Ollama requests and responses.

The offline tests run without Ollama:

```sh
node --test tests/*.test.cjs
python3 -m unittest discover -s tests
```

To compare installed models on the same prompt cases, start Ollama and run:

```sh
node scripts/check-prompts.cjs --list
node scripts/check-prompts.cjs gemma4:12b-it-qat
node scripts/check-prompts.cjs gemma4:e4b-it-qat formal-en conditional polish-table
```

Each JSON line in the report includes the expected meaning and actual output
for a case. The report also records the model and fingerprints of the
configuration, app code, and cases. Automated checks verify output format and
exact classifier labels. Review meaning against the stated expectations.
Add new cases in [`scripts/prompt-cases.json`](scripts/prompt-cases.json).

## License

RepetitorLM's original code is available under the [MIT License](LICENSE).
Bundled browser libraries retain their own licenses. See
[Third-party notices](THIRD_PARTY_NOTICES.txt) and [license texts](licenses/).
Ollama and model weights are separate downloads.
