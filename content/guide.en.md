## Meet Vera {#overview}

Vera is a voice and text assistant for Windows. She runs a language model on your PC, or uses one you already run there. You can ask a question in chat, work on files in a folder you choose, or set a timer without opening the main window.

**Choose the version you want before you download.** [Vera v1.1.2](https://github.com/tripleguard/Vera/releases/tag/v1.1.2) is the published Windows installer. It predates the Rust rewrite. This guide and its screenshots describe **1.1.3 from the source repository**: the redesigned settings, English interface and current Mini Vera animations. Downloading the older installer won’t give you those screens.

The screenshots use the real Rust interface with example conversations, project files and memory, not a personal profile. Some close-up settings examples were captured earlier in the development of 1.1.3, before the compact dialog was finalized.

For a first text conversation, you need only three things: [Vera](#install), [a local model](#model) and [a chat](#first-start). You can leave the microphone and voice files until later.

## What you need {#requirements}

Vera is designed for Windows x64. Your language model, rather than the app window itself, is the main consumer of memory. Below are the platform requirements and practical guidelines for choosing a model.

| Component | Minimum / starting configuration | Recommended |
| --- | --- | --- |
| OS | Windows 10 1809 (build 17763) or newer, x64; system WebView2 | Up-to-date Windows 11 x64 |
| Processor | An x64 CPU compatible with your llama.cpp build; aim for at least 4 physical cores | 6–8 physical cores or more, AVX2 support |
| RAM | From 8 GiB for a small 2B Q4 model with a short context and voice disabled | From 16 GiB for 2–4B models and voice; see the table below for larger models |
| GPU | Not needed in CPU mode | Discrete AMD, Intel or NVIDIA GPU with Vulkan; CUDA is a separate option for compatible NVIDIA GPUs |
| Storage | Space for the app, runtime and model weights as estimated below | SSD, with free space for updates, temporary files and history |
| Microphone and sound | Optional for text chat | Microphone and speakers/headphones for voice mode |
| Internet | For downloading components and using online features | After installation, the local model, memory and voice can work offline |

Core count and memory capacity are guidelines, not fixed hardware minimums enforced by Vera. AVX2 is recommended for performance and compatibility with common llama.cpp CPU builds; the required instruction set depends on the specific runtime. On an older processor, check compatibility with your chosen build. [llama.cpp prerequisites and builds](https://github.com/ggml-org/llama.cpp/blob/master/docs/build.md). If [WebView2](https://developer.microsoft.com/microsoft-edge/webview2/) is missing, install Microsoft Edge WebView2 Runtime.

### Choosing hardware for your local LLM {#hardware-models}

**Approximate planning estimates, not measured speeds or guaranteed compatibility.** For one text GGUF model with 4-bit quantization (such as Q4_K_M), a context of approximately 4096–8192 tokens and no other large models running at the same time:

| Model size | Weights file, approx. | PC RAM: starting point, CPU mode | PC RAM: comfortable headroom | VRAM for offloading most or all layers to the GPU |
| --- | --- | --- | --- | --- |
| 2–4B Q4 | 1–3 GiB | 8 GiB (2B), 12 GiB (4B) | 16 GiB | 4–6 GiB |
| 7–9B Q4 | 4–7 GiB | 16 GiB | 24–32 GiB | 8–12 GiB |
| 12–14B Q4 | 7–11 GiB | 24 GiB | 32 GiB | 12–16 GiB |
| 20–32B Q4 | 12–24 GiB | 32 GiB (20B), 48 GiB (32B) | 48–64 GiB | 24–32 GiB |

B stands for billions of **total** parameters. Even if a mixture-of-experts (MoE) model activates only some of its parameters per token, plan for all of its weights. The values show total installed RAM/VRAM, not memory currently available at launch. Lower values in each range correspond to smaller models; particular architectures and weights can require more. Allow a further 2–4 GiB of system RAM as planning headroom for voice models, image analysis and other open applications, not as a measured footprint of these features.

Estimated file sizes use roughly 4 bits per parameter plus metadata and higher-precision tensors (see [llama.cpp quantization](https://github.com/ggml-org/llama.cpp/blob/master/tools/quantize/README.md)). For example, in the configuration checked during development, Qwen3.5-4B-Q4_K_M occupies 2.52 GiB on disk and the optional BF16 image projector occupies 0.63 GiB. These are file sizes, not RAM usage figures.

When loading a model, you also need memory for Windows, Vera, the context's KV cache and runtime work buffers. Vera defaults to an 8192-token context; try 4096 if memory is tight. A larger context or higher-precision quantization (such as Q8 instead of Q4) increases requirements. Partial GPU offload leaves some weights in system RAM, and integrated graphics use shared system memory rather than adding dedicated RAM. Select CPU if you don't have a discrete GPU.

Ollama and LM Studio connect through a local server on the same PC. If you choose either instead of managed llama.cpp, their weights and context still consume your computer's resources. Response speed and reliable tool use also depend on model architecture, drivers and quantization; memory capacity alone cannot guarantee either.

### How much free disk space to leave {#storage-budget}

The following are planned allowances **in addition to an already installed Windows and its paging file**, not exact distribution sizes:

- **Built Rust app and CPU/Vulkan llama.cpp runtime:** allow at least 3 GiB excluding model weights, with room for downloading and replacing the runtime. Allow about 3 GiB more if installing CUDA because its libraries are downloaded separately.
- **Language model:** add the actual GGUF file size (see the table above). Add together the sizes of all files you keep for multiple models, shards and projectors.
- **Voice, optional:** about 0.52 GiB of package files (Russian and English Sherpa speech recognition, Supertonic 3 and native voice DLLs). Allow 1 GiB extra including headroom.
- **Development from source:** after installing build tools, allow at least 20 GiB for source files, dependencies, the Cargo cache and build artifacts, in addition to weights and voice files. If Build Tools/Windows SDK are not installed yet, allow the space reported by their installer; this can add tens of GiB.

For example, for a built CPU/Vulkan app with one 4B Q4 model (a 2.5–3 GiB file) and voice, leave at least 7 GiB free. History, documents and future models can use more disk space.

**Only if building from source:** Git, Node.js 24 with npm, stable Rust with Cargo and the x64 MSVC toolchain, Microsoft C++ Build Tools with **Desktop development with C++**, the Windows SDK and WebView2 Runtime. Vera itself doesn't require Python. An external Python interpreter is needed only if you ask it to run or syntax-check your own Python script. [Tauri Windows prerequisites](https://v2.tauri.app/start/prerequisites/#windows).

If you're new to Vera, start with a 2–4B Q4 Instruct/Chat model in text mode. On a constrained PC, use a smaller context and economy mode. Move up to larger models for complex tasks when resources permit. [Vera model configuration guidelines](https://github.com/tripleguard/Vera/blob/main/docs/local-model-profiles.md).

## Install Vera {#install}

### Use the published Windows installer (1.1.2) {#installer}

1. Open the official [v1.1.2 release](https://github.com/tripleguard/Vera/releases/tag/v1.1.2). Under **Assets**, download `Vera-Setup-1.1.2.exe`, not the source-code ZIP.
2. The release is **unsigned**. In the folder where you saved it, run `Get-FileHash .\Vera-Setup-1.1.2.exe -Algorithm SHA256` in PowerShell. Compare the full result with the SHA-256 on that release page. If it differs, do not run the file.
3. Start the verified installer. Choose **Полная установка** (full) to fetch the local llama.cpp runtime and the included model option. Choose **Минимальная установка** (compact) if you already use a local model server. **Выборочная установка** (custom) lets you choose individual components such as Supertonic speech output.
4. Launch Vera and send a short typed message. Voice is optional. For buttons and settings specific to this older release, use its [versioned README](https://github.com/tripleguard/Vera/blob/v1.1.2/README.md).

### Run the current Rust app (1.1.3 source) {#source-install}

1. Install the [Windows build prerequisites for Tauri](https://v2.tauri.app/start/prerequisites/), [Node.js 24](https://nodejs.org/en/download) and [Git for Windows](https://git-scm.com/downloads/win). After installing, open a **new** PowerShell so it can find `git`, `node`, `npm` and `cargo`.
2. In a folder where you keep projects, run:

```powershell
git clone https://github.com/tripleguard/Vera.git
cd Vera
npm --prefix ui ci
npm --prefix ui start
```

3. Leave PowerShell open while you use this development build. The first run compiles the desktop app. A chat window with a **Model settings** button is a successful launch; it’s not a failed installation.
4. On subsequent launches, open PowerShell in the same `Vera` folder and run `npm --prefix ui start`. For a custom installer, see the [Rust packaging guide](https://github.com/tripleguard/Vera/blob/main/docs/rust-distribution.md). Its text-only and optional voice components describe a build you make yourself, not a new binary on the Releases page.

Already use Vera? Fully exit it from the Windows system tray and back up your existing profile before an upgrade. The source run normally uses its **own** profile, so an empty history there does not mean your installed copy was erased. See [profile paths](#privacy).

## Get your first reply {#first-start}

1. If your fresh profile opens in Russian, go to **Настройки → Оформление → Язык интерфейса → English**. This changes the controls immediately. It does not translate earlier messages.
2. Open **Settings → Model**. If you already use Ollama or LM Studio, [connect it](#model); otherwise, follow the [GGUF instructions](#model-gguf).
3. Apply the requested restart. When the bottom status reads **Chat ready**, type **“Tell me one interesting fact about the Moon.”** Text should appear in the same conversation, even without a microphone.
4. No reply? Click **Show logs** in the status bar and read the first model error. A microphone or speech-output warning alone should not prevent a text reply. See [troubleshooting](#troubleshooting).

![Vera reports “GGUF model not found” and offers a Model settings button.](./assets/guide/en/first-start.webp "No local model was found. Follow the GGUF setup steps below to set model.path, or open Model settings to connect a local server.")

![The ready Vera chat with the new-session welcome screen and message field.](./assets/guide/en/welcome.webp "A ready text chat. The status bar shows Chat ready; type a message to begin.")

## Connect a local language model {#model}

Use **one** route. With a GGUF, Vera manages the process that runs the model. With an external server, Ollama or LM Studio manages it, and Vera connects to it on the **same PC**. You do not need a cloud account or provider API key.

### GGUF with Vera’s llama.cpp runtime {#model-gguf}

1. Download a compatible **instruction/chat GGUF** from a publisher you trust. For a first test, choose a smaller quantized model intended for your hardware. A multimodal projector file, often named `mmproj…gguf`, is **not** a model on its own.
2. For a source run, place the model in the `Vera` repository root, next to `README.md`. If several models are present, set the exact file instead: fully exit Vera, back up `%LOCALAPPDATA%\VeraDev\Vera\data\config.json` and change **only** `path` inside its existing `model` object. Example value: `"path": "C:/Models/my-chat-model.gguf"`. Substitute your actual filename. Forward slashes are valid in this Windows JSON path.
3. In **Settings → Model**, leave **External LLM server** off. Use the **llama.cpp** control in the status bar to install a compatible runtime if needed. This downloads the program that runs the GGUF, not the model itself.
4. Restart when prompted. Wait for **Chat ready** and send a short message. Normal text chat does not need a vision projector.

Click the new llama.cpp version in the status bar to open the confirmation inside Vera. Choose **Install** to download the update, or press **Esc** to cancel. After installation, you can keep chatting and restart later. Save any terminal work before confirming **Restart**: restarting Vera closes its running terminals.

### Ollama {#model-ollama}

1. Start Ollama and run `ollama list` in PowerShell. If the list is empty, download a **local** chat model in Ollama first; do not choose a cloud-only model.
2. In **Settings → Model**, enable **External LLM server**. Under **API Base URL**, enter `http://localhost:11434/v1` and, for **Server model ID**, paste the full name from `ollama list`, including the tag.
3. Restart when prompted. To check the connection, open `http://localhost:11434/v1/models` in your browser. You should see your model’s ID in the list. [Ollama local server reference](https://docs.ollama.com/api/openai-compatibility)

![External LLM server is enabled, revealing separate fields for the API Base URL and Server model ID.](./assets/guide/en/model-external.webp "This is an example Ollama configuration, not a connection test. Copy the ID reported by your own server; 127.0.0.1 and localhost both refer to this PC.")

### LM Studio {#model-lmstudio}

1. In LM Studio, download and load a local chat model. Open **Developer** and start the local server. Leave LM Studio running.
2. In **Settings → Model**, enable **External LLM server** and enter `http://localhost:1234/v1`, or its local address with the actual port shown by LM Studio, followed by `/v1`. Enter the exact **Server model ID** from `http://localhost:1234/v1/models`. With an empty ID, Vera uses the first model the server lists.
3. Restart when prompted and send a message. The URL in **Vera** ends in `/v1`; the longer `/v1/models` address is for **checking** the list, not the value to save. [LM Studio model list](https://lmstudio.ai/docs/developer/openai-compat/models)

### Tune memory use before chasing speed {#model-resources}

Start with the default resource profile. If Windows slows down when loading a GGUF, try a smaller model or lower **Context size**, then restart. Context controls how much text the model can consider at once; a larger value uses more memory. **Economy** under **Resource profile** uses fewer CPU threads. When using an external server, change its model-loading or GPU options in that server, not in Vera’s llama.cpp controls.

![Vera’s Model settings show the controls for connecting a model and choosing its resource profile.](./assets/guide/en/model.webp "Resource profile and Context size are at the top. To connect Ollama or LM Studio, use External LLM server under Local connection.")

![Expanded generation parameters in Model settings.](./assets/guide/en/model-generation.webp "Generation parameters: start with defaults and expand the controls only when you need to tune the model.")

On a repeat launch of a managed GGUF, Vera can reuse a previously successful partial GPU placement when the model, settings, runtime and available graphics memory remain compatible. That may shorten **loading**, not the time per generated token. If free memory changes, Vera may calculate placement again.

On a PC with limited memory, keep the default context size unless a task needs more. With managed llama.cpp, the extra prompt cache is capped at **384 MiB** for windows up to 8,192 tokens and **512 MiB** for larger windows. That is a ceiling for one cache, not the total RAM the model needs.

### Automatic context sizing and model reasoning {#model-adaptive}

In **Settings → Model → Context selection → Auto**, Vera estimates the weight and KV-cache requirements using GGUF metadata and available memory. Text windows are considered up to 256K tokens, no more than known trained context; vision is capped at 32K and Economy at 8K. RAM and VRAM are not added; the full weight file counts for MoE, not only active experts. After loading, the observed server slot limits the usable window. One recognized startup allocation failure may trigger a retry with half the automatic window. Existing manual selections remain unchanged, and changing the selection requires restarting the model. These are estimates and upper bounds, not a guarantee of loading, speed or quality on every device.

The composer’s **Model default** option leaves reasoning settings to the server. The previous “Auto” (no thinking) and explicit thinking levels remain available; the output is still bounded by the context. Request packing prioritizes mandatory evidence and recent complete turns. With enough free context, the automatic reply ceiling can reach 16K tokens for ordinary answers. It is an upper bound, not a target length; an explicit limit takes priority.

Interactive work begins with an action allowance based on usable context (8, 12, 20 or 32 actions). A newly verified read or a newly confirmed plan stage can earn additional actions, subject to the 128-action safety boundary. Repeated operations, identical evidence and failures do not earn more actions. There is no overall 30-minute interactive deadline; **Stop**, cycle protection and three consecutive errors remain, while background tasks retain their time limit. Exhausting the allowance does not mark unfinished work complete.

[Adaptive context](https://github.com/tripleguard/Vera/blob/main/docs/adaptive-context.md) · [Local model profiles](https://github.com/tripleguard/Vera/blob/main/docs/local-model-profiles.md).

## Set up voice and the microphone {#voice}

### Add speech to a source build {#voice-components}

If text works but voice doesn’t, you don’t need a new chat model. **Sherpa-ONNX** transcribes the microphone; **Supertonic 3** reads replies aloud. They use separate files, none of which are included in a clean source checkout. TinyASR, an experimental offline streaming recognizer for Russian and English, is available only in a separate private 1.1.3 test build. The public source still uses Sherpa-ONNX; this is not a new published release.

| What you want | What to add to your source checkout |
| --- | --- |
| Open an audio device and run the local speech engines | The matching Windows x64 native libraries in `build/native-voice`: `sherpa-onnx-c-api.dll`, `onnxruntime.dll` and `libportaudio64bit.dll`. Use the Windows x64 shared release of [Sherpa-ONNX 1.13.2](https://github.com/k2-fsa/sherpa-onnx/releases/tag/v1.13.2) for the Sherpa library and its accompanying ONNX Runtime. Supertonic requires ONNX Runtime C API 24 or newer. The exact [64-bit PortAudio DLL](https://github.com/spatialaudio/portaudio-binaries/blob/master/libportaudio64bit.dll) is available from the PortAudio binaries project. Avoid DLL mirror sites. |
| Recognize English | From the root of `Vera`, run `node scripts/fetch_english_asr.cjs`. The script downloads and verifies the English recognition model only; it does not install audio libraries or synthesis. |
| Recognize Russian | Place the [Russian Zipformer model](https://huggingface.co/csukuangfj/sherpa-onnx-streaming-zipformer-small-ru-vosk-2025-08-16/tree/main) in `sherpa-onnx-streaming-zipformer-small-ru-vosk-2025-08-16` at the repository root, preserving `encoder.onnx`, `decoder.onnx`, `joiner.onnx` and `tokens.txt`. |
| Hear replies aloud | Prepare the [Supertonic 3 model bundle](https://huggingface.co/Supertone/supertonic-3/tree/main) in `build/supertonic3`, keeping its `onnx` and `voice_styles` directories in place. The project’s [voice bundle layout](https://github.com/tripleguard/Vera/blob/main/docs/rust-distribution.md) lists the components together. |

The [native voice notes](https://github.com/tripleguard/Vera/blob/main/docs/rust-voice.md) cover the component versions and diagnostics. Use the same language for your test as the selected [interface language](#settings). English and Russian are supported, but recognition loads **one language at a time**. Restart the source build after installing files.

### Test input and output separately {#voice-devices}

1. Open **Settings → Voice** and enable **Voice mode**. Choose your **Microphone**. With background listening off, click **Test microphone** and speak. A reported peak shows the device sees a signal; this test does not transcribe or store your speech.
2. Select your **Output device** and click **Test sound**. Then choose **Voice requests only** under **Speak replies** if you want typed conversations to stay quiet. A successful device test does not prove that the Supertonic files are installed.
3. Return to chat, click the microphone once, wait for the listening indicator, and speak one short sentence. Your words should appear in the active conversation. Click again to cancel capture. You can choose from five stock female voices and adjust volume, speed and synthesis quality using the output settings.

![The Voice page separates controls for the microphone from controls for spoken replies.](./assets/guide/en/voice.webp "Test the microphone before enabling hands-free activation. A separate Test sound button checks the selected output device.")

**Keeping text chat light.** In Balanced mode with **Voice requests only**, opening the chat does not preload the speech synthesizer. Vera prepares it when you press the microphone or when the listener hears your wake name, then releases it after about three idle minutes. **Voice and text requests** preloads at startup and keeps the synthesizer ready between replies. Economy loads it on demand and releases it after one idle minute. Turning off speech output frees the idle synthesizer without disabling text chat.

### Enable wake by name and interrupt a reply {#voice-wake}

**Wake by name** is optional and is off on a fresh profile. Enable it in **Settings → Voice** when you want Vera to listen locally in the background. Try **“Vera, set a timer for five minutes.”** You can also say just the wake name, pause, then give your request. Adjust the wake name and wait time in the voice settings. While Vera is speaking, say **“Vera, stop”** using your configured name, or use the on-screen stop control. Turn wake by name off to return to push-to-talk.

![The Speech output and Synthesis settings show the voice, reply mode, volume, speech rate and quality.](./assets/guide/en/voice-output.webp "For speech only after using the microphone, select Voice requests only. Use Speech rate to change pace without changing your chat model.")

![The Voice dropdown lists the recommended Vera option and the named stock female voices.](./assets/guide/en/voice-dropdown.webp "Select a voice, then send another spoken request to hear it. The recommended Vera option and Mira both use the F2 profile; there are five distinct stock profiles.")

## Find and personalize settings {#settings}

**Settings** opens a compact dialog over the chat. The upper-right expand control gives it more room; press **Esc** or use × to close it. On a narrow window, the side navigation becomes a section selector. Click **Find a setting** or press **Ctrl+K** inside the dialog to search; choosing a result opens the matching control and its group. [Scheduled tasks](#automation) still opens separately from the main sidebar.

| Section | What it changes |
| --- | --- |
| Appearance | Interface language and font |
| Color scheme | 60 light and dark themes with palette previews and search |
| Chat | Message text size, density and logs on launch |
| General | Visibility and idle activities of Mini Vera |
| About | Application version, release check and project links |
| Model | Context, resource modes, acceleration, runtime and generation |
| Voice | Capture, wake by name, recognition and speech output |
| Memory | Profile, saved facts and memory map |

### Language, fonts and themes {#settings-appearance}

In **Appearance**, select Russian or English and choose one of six local interface fonts: bundled Inter, Windows system (Segoe UI), Arial, Tahoma, Verdana or Calibri. Your preference survives restarts; if a system font is unavailable, the interface uses a local fallback. Code and terminal text stay monospace. Existing conversations, notes and facts are not translated.

In **Color scheme**, switch between **Light** (30 themes) and **Dark** (30 themes). Use **Search themes…** with a Russian or English palette name in the selected group. Select a swatch to apply it immediately. This uses only local resources.

![The compact Color scheme dialog shows 30 dark palettes and the search field.](./assets/guide/en/settings-overview.webp "Choose Light or Dark, search by palette name, and click a swatch. All eight settings sections remain in the dialog.")

Under **Chat**, message size and density affect conversations rather than Windows display scaling or the desktop character. Enable logs on launch if you want to see tool activity right away.

Most settings save automatically. Finish editing numeric and text fields so Vera can validate them. There is no global Save button. **Apply instructions** applies the edited system prompt, and **Restart** activates changes that need the model to reload.

### Check Vera’s version and updates {#settings-about}

Open **Settings → About** to see and copy the app version. **Check now** contacts the official GitHub Releases only when requested. It distinguishes a newer source build from the latest published release, and links to the release notes; it does not download or install Vera. The **More information → Model runtime** button separately checks llama.cpp and uses the [runtime installation confirmation](#model-gguf). Update checks require a network connection; everyday local chat does not.

![About shows the source version and GitHub release check alongside help links.](./assets/guide/en/about.webp "A source build can be ahead of the published installer. The model runtime check is a separate action.")


## Meet Mini Vera, the desktop companion {#mini-vera}

In floating mode, click the chibi character to open or hide chat; drag her to move her. Point at the shadow below her for **New chat** and microphone shortcuts. Right-click for a short run and jump. She waves when your pointer enters, works at a tiny laptop during a task, and can yawn and fall asleep when idle.

- **Shy and puzzled:** in English, try **“Vera, you’re the best!”** She can blush and cover her face. Her feet stay anchored and the gesture returns to her ordinary pose without resizing. If she needs to ask what you meant, she can shrug; not every question triggers this animation.
- **Music:** when Windows reports music playing in a supported desktop player, such as Spotify or Yandex Music, Mini Vera puts on headphones and dances. The detector doesn’t listen to your audio or read song titles. Telegram voice messages and ordinary browser playback intentionally do not trigger it, even when a browser tab is playing music.
- **Visibility and motion:** in **Settings → General**, turn off idle activities or **Show floating widget**. Restore the widget from the system tray if the chat window is closed. Windows reduced-motion settings can suppress movement.

If you turn the widget off, Vera keeps its window for 30 seconds in case you switch it back on, then releases it and remembers its position. Hiding the chat requests a lower-memory mode from WebView2; it doesn’t end your running terminal.

![General settings separately control the floating character and her idle activities.](./assets/guide/en/general.webp "To keep Mini Vera on screen without idle runs or naps, leave Show floating widget on and turn off Mini-Vera activities.")

[See the animated examples in the project README](https://github.com/tripleguard/Vera#english).

**Search:** the magnifying glass appears while Vera looks up a web source, reads a web page, or searches a permitted folder for a file by name. A fast file lookup may finish before the brief gesture does; the animation doesn’t delay your result. Browsing folders or searching saved memories doesn’t trigger it.

### Seated Mini Vera: the taskbar and music {#mini-seated}

Open **Settings → General → Mini-Vera** and turn on **Sit on the taskbar**. Vera starts at the left of the primary bottom taskbar. Click her head or body to show or hide chat. To move her, drag her head or upper body along the bar or onto another monitor’s bottom taskbar. Dragging doesn’t toggle chat; clicks through her legs reach Windows. She remembers the seat. Turn the option off to restore her old floating position.

Play music in desktop Spotify, Yandex Music or another supported player. Vera puts on headphones, moves her hands and has little notes floating beside her. Pause playback and she takes off the headphones without standing up or changing size. In her ordinary seated pose, she blinks and occasionally waves or swings her legs. Windows reduced motion disables the music animation.

Vera hides when the foreground fullscreen app covers the monitor she sits on or the taskbar auto-hides. A maximized window that leaves the taskbar visible, a background fullscreen window, or a fullscreen app on another monitor should not hide her.

![Mini Vera sitting on the upper edge of the Windows taskbar.](./assets/guide/en/seated.webp)

## Work in a chat {#chat}

Choose **New session** in the sidebar for an unrelated task. Select a saved conversation to continue it, or use **Search** if you have several.

Search matches a case-insensitive substring in titles and previews throughout the selected category, including conversations beyond the current page. Open the archive first to find archived sessions. The list shows up to 200 entries per page with **Previous** and **Next** controls. To search the actual messages rather than their previews, see [recalling past chats](#memory).

Type a request, or paste an image or attach a document before you send it. Be specific: **“Read the attached meeting notes and list only the decisions.”** Stop the current response if you need to correct the request.

Notes, checklists and the drawing canvas are available alongside the conversation. If notes fail to load and no usable backup exists, the editor offers to retry loading them. Auto-save stays disabled until loading succeeds, so an empty editor cannot overwrite the saved notes.

Use **Enter** to send a message and **Shift+Enter** for a new line. For a long draft, use the expand icon at the top-right of the message field. Click it again or press **Esc** in the expanded field to collapse it without losing the text. The left conversation sidebar and right workspace panel can be opened or hidden independently from the top bar. The transitions respect Windows’ reduced-motion preference.

![The expanded message field in a new session.](./assets/guide/en/composer-expanded.webp "Collapse the expanded composer with its corner control or Esc; the draft remains intact.")

For text inside a screenshot, ask Vera to **extract the text**. Windows OCR reads lettering on-device. Interpreting a diagram, a face or a photo is a different task: it needs a compatible vision model and, for managed llama.cpp, its matching projector.

### Formatted answers and copying code {#chat-format}

Markdown in answers supports tables, headings, lists and code blocks. Wide tables scroll sideways. Use the copy icon above a table to get its original Markdown, or the one on a code block to copy code with indentation intact. Completed blocks in supported languages (e.g. Rust, Python, TypeScript, SQL or PowerShell) receive local syntax highlighting; unfinished, unknown or very long blocks remain plain text. The chat does not execute HTML or automatically load remote Markdown images.

![Formatted chat shows a comparison of photo formats and a syntax-highlighted sample script.](./assets/guide/en/conversation.webp "Copy the table as Markdown or the Python code as plain text with indentation. This is a demonstration conversation, not an actual file operation.")

### Screenshot: observe a window or display {#chat-screen}

Ask Vera to explain an error message or help identify an option in an open application.

1. In the composer, choose **+ → Observe window or display**, then enter your question. Alternatively, send “Look at the selected window and explain the error” or `/screen explain this error`. **Remove window observation** removes the editable prefix from the draft.
2. If the model needs a screenshot, it calls `screen_observe`. Choose one window or one display yourself in the Windows picker. No capture precedes that choice; the model cannot choose the surface for you.
3. Vera receives a fresh screenshot, displays the action status and answers using the image. The model may request up to four frames of that same surface during the request; a repeated frame stops further capture. A new request requires a new selection.

This needs a compatible vision GGUF with its active projector (`mmproj`) on Vera’s managed local llama.cpp runtime and enough context. Text-only models and external servers, including local Ollama and LM Studio, cannot use this feature. OCR for manually attached images does not extend to live screen capture. This first version is a separate read-only request: no attachments, skills, mouse clicks, typing, shell or browser control.

Capture is on demand, not background monitoring. If you deny access, press **Stop**, close the window or no frame arrives, Vera does not capture another surface. The Windows capture border stays enabled. Frames are passed to the local model in memory (JPEG up to 2 MiB, at most 1536 pixels along the longest edge); raw pixels are not stored as attachments, in history or logs. The answer text may remain in chat. Small text and protected windows may be unavailable; correct interpretation of every interface is not guaranteed.

[More about the tool and its limits](https://github.com/tripleguard/Vera/blob/main/docs/rust-tools.md#просмотр-экрана--screen-observation).

### Review tool activity and command output {#chat-activity}

Vera’s text and tool calls appear in order. Consecutive actions share a compact summary such as “Ran 2 commands · Read 1 file”. If Vera writes that it found a file and then continues working, the next summary appears **below that update**, not at the start of the reply. A live status shows ongoing work. Conversations without tools need no summary.

- Expand the summary to see the actions in chronological order: shell commands, file reads and writes, browser actions and other operations.
- Expand an individual action. The command, script or action description appears above its actual output. Failed commands display their exit code. Vera indicates when only part of the output is shown.
- Copy the request or output individually using the controls inside the expanded action. With keyboard focus on a row, press Enter to expand it. Press the square Stop button beside the composer to cancel work.

Interrupted and failed operations are not counted as completed. When you reopen a newly completed conversation, summaries retain their positions: history stores tool names, outcomes and positions within the reply, not full command text or output. Older replies without positions show one summary before the answer. Open the logs while the app is running for further diagnostics. Check logs and screenshots for private text, secrets and file paths before sharing them.

**If a tool fails.** Vera may choose another safe read or correct invalid arguments before execution, within the task budget. A path error, denied access or failed write never grants new permissions. If a command failed and might have changed data, Vera does not rerun it automatically: inspect the original result and check the file or folder.

### How Vera verifies task completion {#chat-completion}

Not every successful call means the whole task is done. For explicit creation of named files or an exact transfer of text into a new file, Vera checks the result on disk and stops after the last confirmed write instead of running obsolete calls from the same batch. If a file changes or disappears before the final check, Vera leaves the task incomplete and does not restore its previous bytes without fresh authorization.

If you also asked for an explanation, calculation, app launch or page check, a list of completed files does not replace that step. A command exit code, an accepted window-open request and verified file bytes are distinct outcomes. A text replacement that changes nothing does not add a rewind entry. Inspect the [tool timeline](#chat-activity); actions with side effects are not blindly repeated after denied access or an uncertain result.

### Change the volume, brightness or open an app {#chat-system}

Try **“Volume 5”** for 50%, or **“Volume 5%”** for exactly 5%. **“Brightness 10”** means 100% on a display that supports Windows brightness control. Bare numbers from 0 to 10 use a ten-point scale. Type these commands or speak them; Vera handles supported explicit commands locally without waiting for the language model. With **Voice requests only**, a typed command stays silent.

For **“Open Notepad”**, Vera looks up the installed app by name using Windows App Paths and local Start menu or Desktop shortcuts. It keeps a small index and refreshes it when Windows reports changes, so you don’t have to rescan after each installation. If several apps match, use a more specific name. An executable shortcut is a good fallback for an app Vera cannot find; arbitrary Store app IDs and launcher URLs are not supported.

### See what the model can still read {#chat-context}

Click the small **ring** beside the message box. The **Session context** panel shows how much of the model window is in use, and breaks it down into sources: messages, system instructions, tool definitions and project rules when present. Click a block or row to read its available text. The percentages in the breakdown are shares of the material shown, not of the entire model window. **≈** marks an estimate.

After a restart you can open the same session without sending another message. **Preview** reconstructs the available sources from saved history and current settings, not the exact earlier request. Inspecting the panel doesn’t call the model.

Send `/compact` (or `/сжать`) to summarize older turns; click the resulting chat marker to read the summary. The checkpoint also preserves recorded, confirmed actions and recognized user restrictions, including exact filenames and corrections. That helps retain the task’s constraints, but does not guarantee understanding of arbitrary instructions. Recent complete turns stay in full when they fit, and the original chat and files remain intact. Failed or cancelled compaction does not replace the previously saved checkpoint. Manual compaction is the default. Enable **Automatic context compaction** in Model settings to see a threshold mark: it is 88% of the *usable input budget*, after reserving room for a reply, not 88% of the whole window. Eligible completed text turns can trigger compaction; opening the panel never does.

![The Session context panel breaks a sample request into system instructions, tools and project rules.](./assets/guide/en/context.webp "Select a source to inspect its available text. Raw context describes the last recorded request; after a restart, Preview shows reconstructed sources.")

### Resume a long task after stopping {#chat-resume}

1. Press **Stop** to interrupt work. Cancelling does not delete files already written or mean that every action completed.
2. Open the same conversation and send `/plan`. Vera shows the saved stages, confirmed actions and remaining work. These are records of past results, not guarantees about the files’ present contents.
3. For an unfinished read-only plan, send `/continue` or `/resume`: Vera checks the data needed for the answer again. This works in the same chat, workspace and context scope, if no newer substantive request or active skill has intervened.

**If exactly one file remains.** For example, your original task explicitly named two new files, the first creation is confirmed, and the second file does not exist yet. Ask “Create the remaining project file according to our plan. The first file is already done.” Vera checks the original request and scope, verifies the first file still exists and the other is absent. Only creation of the specified missing file is allowed, without overwriting. Your current model still generates the new content. The completed file is checked for existence, not compared with its earlier contents; review both files before relying on them.

Terminal commands, edits to existing files and other actions with side effects are not replayed by a bare continuation command. If the file state has changed, several outputs remain, the context scope has changed or the saved plan cannot be resumed, specify the remaining actions and restrictions. `/forget-plan` removes the saved plan, not the files.

[How session context and unfinished tasks are stored](https://github.com/tripleguard/Vera/blob/main/docs/session-context.md).

### Edit a message and undo the rewind {#chat-rewind}

Click **Edit** beside a message you sent. Its original text and any available attachment return to the message box. That message and the replies after it leave the active context immediately. Edit and send to continue from there, or click the small **Cancel** next to Send to restore the old conversation. You can reopen the same session and still cancel until you send a replacement.

Vera also rewinds text edits recorded by its own file writer in the same workspace. If you changed a tracked file manually or a required snapshot is missing, Vera stops rather than overwriting your work. This is **not** a system-wide undo: terminal commands, running apps, scheduled tasks, separately saved memories and binary files such as workbooks are not reversed. [What can be undone](https://github.com/tripleguard/Vera/blob/main/docs/session-rewind.md).

### Choose a skill for a request, a chat or all chats {#chat-skills}

A skill gives the model instructions, not new tools. Type `@`, select a name and add a task: for example, `@documents Write a one-page meeting agenda`. Three settings determine which **one** skill goes into a request:

- **One request:** an explicit `@name` overrides the chat setting for this turn without changing it.
- **This chat:** open **Skills**, choose the skill and select **Apply to chat**. If the skill supports modes, enter one in the **Mode** field before applying it. Use `/name off` to opt out in this chat without uninstalling the skill. To inherit the global choice again, select **Use all-chat setting** in the skills panel.
- **All chats:** switch the scope to **All chats** and select **Apply to all chats** or say “Enable short-notes for all chats,” replacing short-notes with an installed skill name. This default applies to existing and new conversations and survives restarts; it does not override a chat’s own selection. “Disable short-notes for all chats” clears only the global default.

**Check what the model received:** send a normal request, then open the [context ring](#chat-context) → **Raw context** and inspect the skill instructions. The last request’s snapshot includes the `@name`, scope (`task`, `session` or `global`), mode and instructions. Inactive skills use no request tokens. After a restart, the preview is not an exact copy of the previous request.

### Install a skill from GitHub {#skills-install}

In chat, type **“Install this skill”** and paste a public GitHub repository link or a link to the folder containing its `SKILL.md`. Alternatively, open **Skills → Add skill**. You can also select your own local file, choose a local folder (only its root `SKILL.md` is read), or write the instructions yourself. You can also attach `SKILL.md` to an installation request.

1. If there are multiple skills, pick a folder. Review the instructions, source, pinned commit and file list. Vera does not execute setup scripts or commands from a README.
2. Select **Install** to add the skill to the `@` menu. Cancel leaves the catalog unchanged. Installing a skill does not activate it.
3. To update, open the skill, choose **Update**, compare the revisions and confirm. From the same view you can restore the previous saved version, disable the skill or remove it. Select the skill again after a version change.

Fetching from GitHub needs internet access, but no API key, Git or npm. Installed instructions work with your local model without contacting GitHub. Files in `references/` (Markdown, TXT, JSON, CSV) are read on demand. For images in `assets/` (PNG, JPEG, WebP), a text-only model gets file information, not the image itself. License notices are supported; private repositories, archives, hooks and executable scripts are not.

Limits: 32 files and 1 MiB per package, 64 KiB for `SKILL.md`, 256 KiB for an individual resource. If the full instructions won’t fit the model’s context, Vera stops before generating an answer. Increase the context window or select a shorter skill. [SKILL.md format and tool permissions](https://github.com/tripleguard/Vera/blob/main/docs/skills.md#english).

## Work with project files and the terminal {#workspace}

### Give Vera a working folder {#workspace-files}

1. Open **Files** in the right-hand panel. Click a folder name to make it the workspace; the chevron expands its tree without changing the workspace. Click `../` at the top to go up one level; above the drive root, choose another drive in the **same panel**. For a test, pick a folder such as `Vera-playground`, not your entire desktop.
2. Ask **“Create hello.html in this folder with the heading Hello, Vera.”** Watch the task plan and log. When it finishes, look for the actual file in the file list and open it to check the result. A written answer alone is not a saved file.
3. For an existing document, attach or drag **that file** into chat and say what to read or change. Back up important originals before asking for edits.

![An example project file tree is open beside a chat that outlines a notes website.](./assets/guide/en/workspace.webp "Files, Terminal and Browser share the right-hand panel. This sample folder contains index.html, README.md, style.css and two subfolders.")

Large directories show up to 200 entries per page, sorted using Windows ordering with folders first. Use **Previous** and **Next** to navigate. A count identifies skipped, inaccessible entries. Creating a file can open the page containing it directly.

### Find a file by name {#workspace-search}

Try **“Find the file budget.xlsx”** or **Find the file “meeting notes.docx”.** A simple name lookup runs locally, without reading files or asking the model. Include the extension or part of the relative path to distinguish copies. Exact matches come first; Vera can also match parts of names, Cyrillic transliteration and small typos. It won’t substitute a PDF if you asked for an XLSX.

Search stays in the selected workspace. Without a workspace, Vera uses configured search folders or its default local locations, not an unrestricted scan of the PC. A partial search is not proof that the file doesn’t exist: select a narrower folder and try again. A request to find **and read** a file is a different task.

### Preview Word and Excel in the side panel {#workspace-office}

Double-click a `.docx` or `.xlsx` under **Files**, or click a supported document Vera attached to chat. The preview opens on the right, locally, without Microsoft Office. For Word, read headings, paragraphs and tables. For Excel, select another sheet and use the paging controls for additional rows.

![The Excel panel with sheet tabs and a table of sample weather observations.](./assets/guide/en/excel-preview.webp "Click a sheet name to switch worksheets without leaving the conversation.")

The preview is **read-only**, not a full Office layout renderer: pictures and charts are not reproduced, and formulas aren’t recalculated. Older `.doc` or `.xls` files must first be saved as `.docx` or `.xlsx` in a compatible editor.

![A Word document in the right-hand panel with a heading, body text and a table.](./assets/guide/en/word-preview.webp "The Word file stays beside the chat. Open it in your usual editor if you need the original page layout.")

### Make or edit an Excel workbook {#workspace-excel}

Choose a working folder, then ask **“Create budget.xlsx with sheets Income and Expenses. On Expenses, put Category in A1 and Amount in B1.”** To change it later: **“In budget.xlsx, on Expenses, set B2 to the number 12.”** Name the workbook, sheet and cell; ask to **add a sheet** explicitly if it doesn’t exist. You can also append rows or ask Vera to list the sheets. Open the result in the [preview](#workspace-office) to verify it.

Vera writes a workbook locally: no Excel installation or Python runtime is needed. Distinguish a number from text and a formula from a literal starting with `=`. For example, ask explicitly to put the formula `=SUM(B2:B7)` in B8 on the same sheet. Only a limited set of simple formulas is accepted; open the workbook in Excel or another spreadsheet app to recalculate. Back up complex workbooks; macros, external links and the full Excel object model aren’t part of this editor. If a complex edit is rejected, check the sheet name and try one change at a time.

### Create a presentation from real data {#workspace-slides}

Try **“@presentations Create a four-slide PPTX for a project review. Compare cold start (76 ms) with warm start (24 ms); use images/prototype.png on the introduction.”** Put the picture in the workspace first. Vera can arrange steps, comparisons and takeaways differently, add an editable chart for comparable labelled numbers, and embed a named local PNG or JPEG. It doesn’t invent missing chart values or fetch illustrations automatically. Open the resulting deck in a presentation app to review layout and sources.

### Continue a project {#workspace-project}

If your folder has an `AGENTS.md` in its root, Vera automatically includes a bounded excerpt on ordinary model requests when it fits. Open the context panel to see whether it was included; use the project control to disable or re-enable it for that folder. Edits take effect on the next request. Project rules can describe conventions, but cannot grant tools or skip confirmations.

Continue in the same conversation and name the file or subfolder: **“In hello.html, add a second paragraph.”** Vera can navigate and create subfolders instead of treating a file path as a chat message. For a separate, new one-file HTML project, Vera’s creation flow chooses a free filename if `index.html` is already taken. An explicit request to edit an existing file is different and can change it.

### Understand the two terminals {#workspace-terminal}

The **Terminal** tab is an interactive Windows **CMD** session for commands you type. When you ask the **agent** to run a project command, it uses a separate **PowerShell** session and asks for your approval. Read the proposed command and working folder first. Approval grants the command your Windows user’s access, including access outside the selected folder and to the network. The folder picker is not a security sandbox.

You can also type **“Open the terminal”** in chat. This opens the interactive CMD tab directly or brings back the existing session; opening the tab does not need approval and does not run a model-generated command. **Show logs** lets you copy the request, actual tool activity and the final reply. When the local model returns its optional diagnostic output, it is logged separately; with thinking off there may be no such entry. Review the log for private text and paths before sharing it.

In the interactive CMD tab, **Clear** waits for the current terminal session to confirm success; a failure leaves the visible output intact. Input is delivered in order. If a long paste might not have arrived in full, Vera pauses input and displays a warning. Dismiss it, then check the actual command line before pressing Enter. The terminal Stop control works independently of the input queue.

## Browse the web and find sources {#browser}

Open the **Browser** tab next to Files and Terminal. Vera uses its own WebView2 tabs, not a tab already open in Edge, Chrome or Firefox. To read an open document, try “Summarize the current tab in three bullets.”

### Browser control and Google search {#browser-control}

For a multi-step task, explicitly ask Vera to use the built-in browser or choose the `@browser` skill. For example:

- **“Google the capital of Australia”** — open a normal, visible Google results page.
- **“Search Google in the built-in browser for ‘official Rust documentation’ and compare two sources”** — search, follow links and read pages.
- **“Scroll down on the current page, open the documentation section, then go back”** — control the visible tab. To continue, name the link or section you want.

Vera reads visible text, follows verified links, returns to an address visited earlier in the current task, scrolls up or down by roughly one screen, and uses permitted GET search forms. The Windows mouse pointer stays where it is. Expandable details, links to sections, and in-page tabs built from ordinary HTML links or CSS switches are also supported. Controls that rely on arbitrary JavaScript must be operated manually: Vera does not run scripts supplied by a model or website.

Vera reads a compact snapshot of visible text and available controls rather than the whole page or repeated copies of past snapshots. Unchanged elements can retain their references between consecutive snapshots of one document. A changed or disappearing reference becomes stale: Vera can refresh the same confirmed page once, but will not automatically click a replacement element. If two links share a label, name the section containing the one you want. A fact absent from a limited snapshot may still be on the page; scroll or specify the section.

The initial allowance is seven actions. Newly verified facts earn additional actions; repeated evidence and refreshed identifiers alone do not. Retained excerpts and source counts depend on the usable context window, bounded by 128 actions and 24 retained sources. An identical action without progress is not repeated. The interactive workflow has no artificial overall navigation or model-generation deadline: it waits for page events and your model may take time. Press **Stop** when you no longer want to wait. Closing or switching the awaited tab interrupts its read, and hiding the panel or window pauses browser control. Expand the [tool timeline](#chat-activity) to inspect its progress.

Vera supports up to three live browser tabs. If all are occupied, close one or ask Vera to continue in an open tab. Sign-in, CAPTCHAs, other form submissions and controls requiring arbitrary site handlers remain manual. Don’t paste passwords or access codes into chat. Site protection, Google availability and network problems can stop a task; Vera does not bypass or automatically retry blocks.

### Ordinary web search and browser fallback {#browser-search}

For a request such as “Find news about a Rust release and include sources”, you don’t need to open a tab. Vera first uses fast HTTP search through Brave and DuckDuckGo, for up to 16 seconds. If no suitable results or readable pages are found, an active chat can send the same public query to Google once through a temporary private WebView2. The browser-results phase lasts at most five seconds, with a total network budget of 28 seconds for the ordinary search including optional fallback, not counting answer generation. A successful ordinary search returns without waiting for the fallback.

The temporary page neither changes your open browser tabs nor uses their cookies. No additional model call is needed to control it. Fallback does not run without an active chat, with Vera minimized, when the browser is busy, or when all tab slots are occupied. Stop cancels the wait. Disable this optional step with `web_search.browser_fallback: false` in the configuration.

Vera cites sources it has actually read; unavailable pages are not treated as verified facts. If it cannot ground a summary, it may show labelled source excerpts instead. Straightforward questions about stable information may receive a local answer, while clear public questions about current prices, changes in office or other explicitly up-to-date facts use web search. Without a network connection, Vera cannot verify current information. Ask for an answer “without the internet” to exclude network search.

[More about the built-in browser](https://github.com/tripleguard/Vera/blob/main/docs/browser.md) · [Ordinary web search and its limits](https://github.com/tripleguard/Vera/blob/main/docs/rust-web-tools.md).

### Local clock or online sources? {#browser-time}

**“What time is it?”** or **“What year is it?”** uses the PC’s clock, not a web result. If it’s wrong, first check Windows date, time and time zone. **“When was this product released?”** is a different question: ask for a source, open the cited page and check that its date refers to the release, not to the article update. If search is rate-limited or the date cannot be verified, try again later or give Vera the public source URL.

## Inspect, edit and forget memories {#memory}

Ask **“Remember that my name is Alex.”** Then ask **“What is my name?”** To see what was actually stored, open **Settings → Memory**. Search the map or list, edit an incorrect profile detail, or pin or delete a fact.

![The Memory page shows how to inspect saved information; the example uses a demonstration profile.](./assets/guide/en/memory.webp "Map shows how a sample project, fact and preference relate. Use List to review entries individually.")

![The list of saved facts in the English Memory settings demo.](./assets/guide/en/memory-list.webp "List view for searching, pinning and removing individual saved facts.")

A question, quotation or isolated place name isn’t a personal fact. Vera checks suggested facts against your own words before saving them. A saved fact is not the same thing as a chat transcript. Removing a fact is not a way to erase the message in which you originally told Vera. Manage the conversation separately in chat history. Project context is separate from personal facts.

For full-text lookup in messages from other unarchived chats, try “Find the project description in my past chats.” The first lookup over a large history can take time to create its local index. Several memory reads within a single tool batch may reuse a checked snapshot; a new independent request sees changes.

## Set a timer, reminder or scheduled task {#automation}

For a one-off timer, say **“Set a timer for five minutes.”** To set up a recurring job, open **Scheduled tasks** in the sidebar, not Settings. Select **New scheduled task**, then **Custom task** or **Template**.

1. Choose **Reminder** for a notification, or **Run a task** for work that needs Vera’s tools. Write an instruction that names the result you expect.
2. Choose a frequency and local time. Click **Create task** to enable it now, or **Save paused** if you want to check it first. To change it later, select it in the list and click **Save**.
3. For a first test, choose a time a few minutes ahead and leave Vera running, including in the tray. A local schedule cannot wake a powered-off PC. If an action was missed, Vera asks **Run now** or **Skip** instead of silently running a backlog.

**Silence a ringing timer:** click **×** on the timer strip in Vera, close the main Vera window, or dismiss that timer’s Windows notification yourself. Simply letting the Windows banner fade does not silence it. With wake by name enabled, say **“Vera, stop the timer.”** This stops the current alarm locally, even without the language model; it does not cancel later timers.

![The Scheduled tasks drawer with the instruction, task type, time and Save paused controls.](./assets/guide/en/automation.webp "Use a template as a starting point or write your own instruction. Create task enables the schedule; Save paused does not.")

### News briefings, opening apps and scheduled documents {#automation-examples}

- **News:** say **“Every morning send me an IT news roundup.”** If you haven’t supplied a time, answer Vera’s follow-up, for example **“08:30.”** The news digest checks RSS/Atom feeds for dated publications from the last **72 hours**. It filters by topic and skips previously used links or matching normalized headlines. Each item includes its source, publication time and original link. If no qualifying new items are available, Vera says so; there need not be five stories every day.
- **Open an app:** **“Launch Notepad every day at 17:00.”** The application must be installed and discoverable on this PC. Choose **Run a task**, not a reminder, if configuring this in the sidebar.
- **Research → document → chat:** create a **Run a task** instruction such as **“Find two recent public space-mission updates. Write a DOCX with the date and source link under each item, then attach it here.”** Once successful, use **Open chat** on the task to find the result and file. The model and network must be available. Check important facts against the cited pages: if a required detail cannot be supported, Vera can report an incomplete run instead of sending a document. For a difficult comparison, narrow the request and retry rather than treating an incomplete result as verified.

## Know what stays on your computer {#privacy}

With a local model and installed speech assets, chat generation, speech recognition and synthesis run on your PC. An external model address must be loopback: choosing a local model rather than a cloud-backed model in that server matters. Downloads, websites, web search, weather and exchange rates use the network. A URL or search term you send to an online service leaves the PC.

Chat history is stored locally in SQLite; longer-lived facts and settings use separate files. The Rust **source run** normally stores its data in `%LOCALAPPDATA%\VeraDev\Vera\data`. A **packaged Rust build** uses `%LOCALAPPDATA%\Vera\data`. Paste the path into the address bar of File Explorer; these are profile folders, not the source checkout. Exit Vera completely before copying a profile, and back it up privately: it can contain messages, memory and attachments. See the [backup and migration notes](https://github.com/tripleguard/Vera/blob/main/docs/rust-distribution.md).

Local indexes for session and chat search live in SQLite and can contain derived tokens from titles, previews and messages. Protect the database, its WAL and backups as you would the original conversations. Full browser page snapshots are not written to the audit log; commands, outputs, conversations and other diagnostic data may still contain private information.

During [window or display observation](#chat-screen), raw pixels are excluded from history, context previews and logs. After the first successful user-authorized frame, Vera stops writing raw stderr from its managed model server to a log for the rest of that runtime instance, even after stopping the task. The stream is still drained and numerical diagnostics are retained; existing logs are not deleted. The model’s answer can still contain details from the frame.

## When something doesn’t work {#troubleshooting}

### Vera won’t open, or my screens look different {#troubleshooting-start}

- **Old layout or no English switch:** check which version you launched. The v1.1.2 installer and the Rust source build coexist; the screenshots here show the latter. Use [the source steps](#source-install) for this interface.
- **Build command not found:** open a fresh PowerShell and check `git --version`, `node --version` and `cargo --version`. Run the npm commands in the cloned repository. A linker or SDK error points to the MSVC C++ build tools/Windows SDK, not a missing chat model. A missing WebView2 error points to the Windows runtime.
- **No desktop character:** open **Settings → General → Show floating widget** or restore it from Vera’s tray icon.

### No model response, skill stalled, or no file appeared {#troubleshooting-model}

- For **GGUF**, confirm both pieces exist: a compatible llama.cpp runtime and the actual model file. Check `model.path` for a typo or stale path, then restart. A projector alone won’t start text chat. Reduce context size or choose a smaller model if memory runs out.
- For **Ollama or LM Studio**, leave the local server running and open its `/v1/models` endpoint. Connection refused usually means the server is stopped or the port is wrong. An empty list means no model is available. If you get 401 or 403, check the server’s local access policy rather than exposing it to the network.
- For **files or skills**, wait for **Chat ready**, select a working folder, and include an instruction after `@skill`. Open the task plan and **Show logs**; check the first failed action and the target path before retrying. In Logs, select the relevant text and press **Ctrl+C**, or use **Copy all logs**. Review paths, prompts and filenames before sharing.
- For a managed model that actually started, `llama-server.rust.log` is in the `logs` subfolder of the [profile’s data folder](#privacy). If the runtime or weights were never found, there may be no server log: look at the chat startup message instead.

If a reply takes longer than expected, inspect the [tool timeline](#chat-activity) and the first failed action. If work was interrupted, check [the saved plan and continuation rules](#chat-resume) before issuing another command. For interactive browsing, use [Stop and continue](#browser-control) rather than restarting Vera. A malformed model stream or an ambiguous batch of arguments is rejected before that batch executes; earlier completed actions may remain.

If Vera cannot observe a window, check for a compatible vision GGUF, its active projector and enough context on Vera’s managed local runtime, not an external server. Capture requires an open interactive Windows session. If the surface has closed, make a new request and select it again. See [screen observation](#chat-screen).

### The microphone or spoken reply is silent {#troubleshooting-voice}

First send a typed message. If it works, don’t reinstall the language model. Go to **Settings → Voice**, turn off **Wake by name** for the test and run **Test microphone**. If there is no signal, check Windows microphone permission for desktop apps and select the connected input. If Vera hears sound but transcribes nothing, check the installed recognition files and chosen language. If text appears but you hear no reply, inspect **Speak replies**, output device, volume and the Supertonic files. [Voice setup and tests](#voice-devices).

### Harness regression tests {#harness-tests}

For development from source, prepare the dependencies and run these commands from the repository root:

```powershell
npm --prefix ui run test:harness
npm --prefix ui run test:harness -- native
npm --prefix ui run test:harness -- model --model ".\models\example.gguf" --ctx 4096 --seed 42
```

- **quick** (default) — quick Rust tests and outcome checks; no model, desktop or GPU required.
- **native** — the actual desktop app with scripted local model responses. Checks the file state, plan, browser and history rather than exact response wording.
- **model** — separate run with your text GGUF and compatible local llama-server (replace the sample model path). Checks short tasks: answering directly, creating a file from a source and finding a current fact on a local page. This is not a public-web or general model-capability benchmark.

Tests use isolated profiles. Model runs default to CPU with memory checks; GPU offload is explicit and requires supported telemetry. The fixed model test profile caps each generation at 512 tokens and disables reasoning only for the test. A quick pass does not imply a native or model pass. Read the case ID, outcome and reason in `build/harness-regression-*/report.json`: exit 0 means all required cases for that lane passed, 1 means failure, 2 means blocked or incomplete. Compare matching suite revisions, seeds, models, runtimes, windows and hardware.

`npm --prefix ui run test:rust-chat` also includes deterministic screen observation checks using synthetic frames. A real vision-model run is opt-in via `VERA_SCREEN_TEST_GGUF` and `VERA_SCREEN_TEST_MMPROJ`; it does not exercise the manual Windows picker.

[Full regression test and comparison guide](https://github.com/tripleguard/Vera/blob/main/docs/harness-regression.md).
