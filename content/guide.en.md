## Meet Vera {#overview}

Vera is a voice and text assistant for Windows. She runs a language model on your PC, or uses one you already run there. You can ask a question in chat, work on files in a folder you choose, or set a timer without opening the main window.

**Choose the version you want before you download.** [Vera v1.1.2](https://github.com/tripleguard/Vera/releases/tag/v1.1.2) is the published Windows installer. It predates the Rust rewrite. This guide and its screenshots describe **1.1.3 from the source repository**: the redesigned settings, English interface and current Mini Vera animations. Downloading the older installer won’t give you those screens.

The screenshots use the real Rust interface with example conversations, project files and memory, not a personal profile.

For a first text conversation, you need only three things: [Vera](#install), [a local model](#model) and [a chat](#first-start). You can leave the microphone and voice files until later.

## What you need {#requirements}

- **Windows x64.** The current Rust desktop app displays its interface using Microsoft Edge WebView2. If the runtime is missing, install Microsoft’s [Evergreen WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/).
- **A model that fits your PC.** The current source checkout does not include language-model weights. Use a compatible local GGUF file or a model already loaded in Ollama or LM Studio. Disk, RAM and video memory requirements vary with the model and context size. A microphone and an NVIDIA GPU are not required for text chat.
- **Internet for setup.** Download the app, model and any optional components while online. Local chat and installed voice models do not need an internet connection to generate a reply. Website visits and online searches do.
- **Only if building from source:** Git, Node.js 24 and npm, stable Rust with Cargo for Windows MSVC, Microsoft C++ Build Tools with **Desktop development with C++** and a Windows SDK. The Rust app itself has no Python backend. You don’t need these build tools for the published installer.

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

![The new session has no GGUF configured and offers a Model settings button.](./assets/guide/en/first-start.webp "In this clean demo profile, no model is configured. The startup diagnostic may appear in Russian even after switching the interface to English.")

![The ready Vera chat with the new-session welcome screen and message field.](./assets/guide/en/welcome.webp "A ready text chat. The status bar shows Chat ready; type a message to begin.")

## Connect a local language model {#model}

Use **one** route. With a GGUF, Vera manages the process that runs the model. With an external server, Ollama or LM Studio manages it, and Vera connects to it on the **same PC**. You do not need a cloud account or provider API key.

### GGUF with Vera’s llama.cpp runtime {#model-gguf}

1. Download a compatible **instruction/chat GGUF** from a publisher you trust. For a first test, choose a smaller quantized model intended for your hardware. A multimodal projector file, often named `mmproj…gguf`, is **not** a model on its own.
2. For a source run, place the model in the `Vera` repository root, next to `README.md`. If several models are present, set the exact file instead: fully exit Vera, back up `%LOCALAPPDATA%\VeraDev\Vera\data\config.json` and change **only** `path` inside its existing `model` object. Example value: `"path": "C:/Models/my-chat-model.gguf"`. Substitute your actual filename. Forward slashes are valid in this Windows JSON path.
3. In **Settings → Model**, leave **External LLM server** off. Use the **llama.cpp** control in the status bar to install a compatible runtime if needed. This downloads the program that runs the GGUF, not the model itself.
4. Restart when prompted. Wait for **Chat ready** and send a short message. Normal text chat does not need a vision projector.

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

## Set up voice and the microphone {#voice}

### Add speech to a source build {#voice-components}

If text works but voice doesn’t, you don’t need a new chat model. **Sherpa-ONNX** transcribes the microphone; **Supertonic 3** reads replies aloud. They use separate files, none of which are included in a clean source checkout.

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

### Enable wake by name and interrupt a reply {#voice-wake}

**Wake by name** is optional and is off on a fresh profile. Enable it in **Settings → Voice** when you want Vera to listen locally in the background. Try **“Vera, set a timer for five minutes.”** You can also say just the wake name, pause, then give your request. Adjust the wake name and wait time in the voice settings. While Vera is speaking, say **“Vera, stop”** using your configured name, or use the on-screen stop control. Turn wake by name off to return to push-to-talk.

![The Speech output and Synthesis settings show the voice, reply mode, volume, speech rate and quality.](./assets/guide/en/voice-output.webp "For speech only after using the microphone, select Voice requests only. Use Speech rate to change pace without changing your chat model.")

![The Voice dropdown lists the recommended Vera option and the named stock female voices.](./assets/guide/en/voice-dropdown.webp "Select a voice, then send another spoken request to hear it. The recommended Vera option and Mira both use the F2 profile; there are five distinct stock profiles.")

## Find and personalize settings {#settings}

Open **Settings** and search for the specific change you want, such as **microphone** or **context**. A result takes you to the matching control and opens its group. The seven sections are **Appearance**, **Chat**, **General**, **Model**, **Voice**, **Memory** and **Automation**.

![The English settings overview shows a search box and sections for display, chat, the model and voice.](./assets/guide/en/settings-overview.webp "Find a setting at the upper right searches across all seven sections.")

- **Appearance:** choose a theme or switch the interface between Russian and English. Built-in command phrases follow the language; existing notes, files and conversations keep their original text.
- **Chat:** adjust message size and spacing, or choose whether the log opens automatically. These settings affect chat messages, not the Windows display scale or the desktop character.
- **General:** show or hide Mini Vera, or turn off her idle activities without turning off chat.

![Appearance settings show the interface-language selector and theme choices in a demo profile.](./assets/guide/en/appearance.webp "Use Interface language to switch between English and Russian; you can keep the same theme.")

![Chat settings offer message size, spacing and the option to open logs automatically.](./assets/guide/en/chat.webp "Turn on the log preference if you want to see tool activity every time Vera starts.")

Most options save automatically. There is no global **Save** button. Finish editing a number or text field so Vera can validate it. **Apply instructions** applies a changed system prompt, and **Restart** activates changes that need the model to reload.

## Meet Mini Vera, the desktop companion {#mini-vera}

Click the chibi character to open or hide chat; drag her to move her. Point at the shadow below her for **New chat** and microphone shortcuts. Right-click for a short run and jump. She waves when your pointer enters, works at a tiny laptop during a task, and can yawn and fall asleep when idle.

- **Shy and puzzled:** in English, try **“Vera, you’re the best!”** She can blush and cover her face. If she needs to ask what you meant, she can shrug; not every question triggers this animation.
- **Music:** when Windows reports music playing in a supported desktop player, such as Spotify or Yandex Music, Mini Vera puts on headphones and dances. The detector doesn’t listen to your audio or read song titles. Telegram voice messages and ordinary browser playback intentionally do not trigger it, even when a browser tab is playing music.
- **Visibility and motion:** in **Settings → General**, turn off idle activities or **Show floating widget**. Restore the widget from the system tray if the chat window is closed. Windows reduced-motion settings can suppress movement.

![General settings separately control the floating character and her idle activities.](./assets/guide/en/general.webp "To keep Mini Vera on screen without idle runs or naps, leave Show floating widget on and turn off Mini-Vera activities.")

[See six animated examples in the project README](https://github.com/tripleguard/Vera#english).

## Work in a chat {#chat}

Choose **New session** in the sidebar for an unrelated task. Select a saved conversation to continue it, or use **Search** if you have several. Type a request, or paste an image or attach a document before you send it. Be specific: **“Read the attached meeting notes and list only the decisions.”** Stop the current response if you need to correct the request. Notes, checklists and the drawing canvas are available alongside the conversation.

For text inside a screenshot, ask Vera to **extract the text**. Windows OCR reads lettering on-device. Interpreting a diagram, a face or a photo is a different task: it needs a compatible vision model and, for managed llama.cpp, its matching projector.

![A demonstration conversation asks Vera for a short plan for a notes website.](./assets/guide/en/conversation.webp "In this example, the reply is a plan. It does not claim that a website or file has already been created.")

### Use a skill for one request {#chat-skills}

Type `@` in the message box, choose a skill, and **add an instruction**. The built-in skills are `@documents`, `@presentations` and `@browser`. For example, choose a [workspace folder](#workspace-files), then send **“@documents Create a one-page meeting agenda in that folder.”** Selecting a skill only prepares the message; it doesn’t run a task by itself. A skill applies to this request, not to the entire conversation.

## Work with project files and the terminal {#workspace}

### Give Vera a working folder {#workspace-files}

1. Open the side panel, switch to **Files**, and use **Choose workspace folder**. Start with an empty folder such as `Vera-playground`, not your whole desktop.
2. Ask **“Create hello.html in this folder with the heading Hello, Vera.”** Watch the task plan and log. When it finishes, look for the actual file in the file list and open it to check the result. A written answer alone is not a saved file.
3. For an existing document, attach or drag **that file** into chat and say what to read or change. Back up important originals before asking for edits.

![An example project file tree is open beside a chat that outlines a notes website.](./assets/guide/en/workspace.webp "Files, Terminal and Browser share the right-hand panel. This sample folder contains index.html, README.md, style.css and two subfolders.")

### Continue a project {#workspace-project}

Continue in the same conversation and name the file or subfolder: **“In hello.html, add a second paragraph.”** Vera can navigate and create subfolders instead of treating a file path as a chat message. For a separate, new one-file HTML project, Vera’s creation flow chooses a free filename if `index.html` is already taken. An explicit request to edit an existing file is different and can change it.

### Understand the two terminals {#workspace-terminal}

The **Terminal** tab is an interactive Windows **CMD** session for commands you type. When you ask the **agent** to run a project command, it uses a separate **PowerShell** session and asks for your approval. Read the proposed command and working folder first. Approval grants the command your Windows user’s access, including access outside the selected folder and to the network. The folder picker is not a security sandbox.

## Read a page in the built-in browser {#browser}

Open the **Browser** tab next to Files and Terminal and enter a public web address. Once a page loads, try **“Summarize the current tab in three bullets.”** For an explicit browser task, choose `@browser` before writing the request. Vera uses its own WebView2 tab, not a tab already open in Edge, Chrome or Firefox.

The current-page snapshot and a web search are different: one reads the page you opened; the other looks for sources online. Sign in yourself when a site requires it; don’t paste passwords into chat. If a guide is behind a login or a page won’t load, open a public page first to check whether the tab works.

## Inspect, edit and forget memories {#memory}

Ask **“Remember that my name is Alex.”** Then ask **“What is my name?”** To see what was actually stored, open **Settings → Memory**. Search the map or list, edit an incorrect profile detail, or pin or delete a fact.

![The Memory page shows how to inspect saved information; the example uses a demonstration profile.](./assets/guide/en/memory.webp "Map shows how a sample project, fact and preference relate. Use List to review entries individually.")

![The list of saved facts in the English Memory settings demo.](./assets/guide/en/memory-list.webp "List view for searching, pinning and removing individual saved facts.")

A saved fact is not the same thing as a chat transcript. Removing a fact is not a way to erase the message in which you originally told Vera. Manage the conversation separately in chat history. Project context is separate from personal facts.

## Set a timer, reminder or scheduled task {#automation}

For a quick timer, type or say **“Set a timer for five minutes.”** For a recurring reminder, open **Settings → Automation**:

1. Click **Add task**. Give it a useful description, such as **“Stand up and stretch.”**
2. Set **Task type** to **Reminder**, choose a repeat schedule, and enter the time. A reminder notifies you; it is not permission to run a command.
3. Click **Create task**. A new task starts disabled by default; enable it when you’re ready. Check its time and enabled state in the list. Existing edits save automatically. To change the type of an existing task, create a replacement.
4. For a first test, set a reminder a few minutes ahead and leave Vera running. Do not rely on it to wake a sleeping or powered-off PC.

![The Automation page has an empty schedule and an Add task button.](./assets/guide/en/automation.webp "No active tasks is normal in a fresh profile. Add task starts a draft; it does not immediately schedule anything.")

## Know what stays on your computer {#privacy}

With a local model and installed speech assets, chat generation, speech recognition and synthesis run on your PC. An external model address must be loopback: choosing a local model rather than a cloud-backed model in that server matters. Downloads, websites, web search, weather and exchange rates use the network. A URL or search term you send to an online service leaves the PC.

Chat history is stored locally in SQLite; longer-lived facts and settings use separate files. The Rust **source run** normally stores its data in `%LOCALAPPDATA%\VeraDev\Vera\data`. A **packaged Rust build** uses `%LOCALAPPDATA%\Vera\data`. Paste the path into the address bar of File Explorer; these are profile folders, not the source checkout. Exit Vera completely before copying a profile, and back it up privately: it can contain messages, memory and attachments. See the [backup and migration notes](https://github.com/tripleguard/Vera/blob/main/docs/rust-distribution.md).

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

### The microphone or spoken reply is silent {#troubleshooting-voice}

First send a typed message. If it works, don’t reinstall the language model. Go to **Settings → Voice**, turn off **Wake by name** for the test and run **Test microphone**. If there is no signal, check Windows microphone permission for desktop apps and select the connected input. If Vera hears sound but transcribes nothing, check the installed recognition files and chosen language. If text appears but you hear no reply, inspect **Speak replies**, output device, volume and the Supertonic files. [Voice setup and tests](#voice-devices).
