// Copyright © Plain Concepts S.L.U. All rights reserved. Use is subject to license terms.
//
// The playground page: starts the engine on the left, the editor on the right, and runs the script again
// every time it changes.

(function () {
  "use strict";

  const ASSEMBLY = "Evergine.Playground.Web";
  const CANVAS_ID = "evergine-canvas";
  const RUN_DELAY_MS = 600;
  const MONACO_BASE = "https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.45.0/min";

  const EXAMPLES = [
    { file: "hello-cube.js", name: "Hello cube" },
    { file: "behaviors.js", name: "Behaviors in JavaScript" },
    { file: "materials-lights.js", name: "Materials and lights" },
    { file: "camera.js", name: "Moving the camera" },
    { file: "spawner.js", name: "Adding and removing entities" },
  ];

  const canvas = document.getElementById(CANVAS_ID);
  const consolePanel = document.getElementById("console");
  const statusLine = document.getElementById("status");
  const examplesSelect = document.getElementById("examples");
  const autoRun = document.getElementById("auto");

  let editor = null;
  let engineRunning = false;
  let runTimer = null;
  let currentExample = null;

  // The engine's frame loop helper in evergine.js keeps its callback here.
  window.App = window.App || {};

  // ---------------------------------------------------------------------------------------------------------
  // Status and console
  // ---------------------------------------------------------------------------------------------------------

  function setStatus(text, kind) {
    statusLine.textContent = text;
    statusLine.className = "status" + (kind ? " " + kind : "");
  }

  function print(kind, parts) {
    const line = document.createElement("div");
    line.className = kind;
    line.textContent = parts.map((part) => (typeof part === "string" ? part : formatValue(part))).join(" ");
    consolePanel.appendChild(line);
    consolePanel.scrollTop = consolePanel.scrollHeight;
  }

  function formatValue(value) {
    if (value instanceof Error) {
      return value.message;
    }
    if (value && typeof value === "object" && typeof value.toString === "function" && value.toString !== Object.prototype.toString) {
      return value.toString();
    }
    try {
      return JSON.stringify(value);
    } catch (error) {
      return String(value);
    }
  }

  for (const kind of ["log", "info", "warn", "error"]) {
    const original = console[kind].bind(console);
    console[kind] = (...args) => {
      original(...args);
      if (engineRunning) {
        print(kind === "info" ? "log" : kind, args);
      }
    };
  }

  Evergine.on("error", ({ error, where }) => {
    const location = lineOf(error);
    print("error", [`${where === "script" ? "Error" : `Error in ${where}`}${location}: ${error.message}`]);
    setStatus(error.message, "bad");
  });

  Evergine.on("ran", (info) => {
    if (info.ready) {
      engineRunning = true;
      setStatus("Engine ready", "good");
      runNow();
      return;
    }
    setStatus(`Ran in ${info.milliseconds.toFixed(0)} ms`, "good");
  });

  // new Function puts two lines of its own and one of ours ("use strict") before the script.
  function lineOf(error) {
    const match = /<anonymous>:(\d+):(\d+)/.exec(error && error.stack || "");
    return match ? ` (line ${Number(match[1]) - 3})` : "";
  }

  // ---------------------------------------------------------------------------------------------------------
  // Code: examples and sharing
  // ---------------------------------------------------------------------------------------------------------

  function encode(code) {
    return btoa(unescape(encodeURIComponent(code)));
  }

  function decode(text) {
    return decodeURIComponent(escape(atob(text)));
  }

  function codeFromLink() {
    const match = /code=([^&]+)/.exec(location.hash);
    if (!match) {
      return null;
    }
    try {
      return decode(decodeURIComponent(match[1]));
    } catch (error) {
      return null;
    }
  }

  async function loadExample(file) {
    const response = await fetch(`playground/examples/${file}`);
    return response.text();
  }

  // Shows the example the code comes from while it is unchanged, and "Custom code" otherwise, so that choosing
  // any example in the list, the one being edited included, always loads it.
  function syncExampleSelection() {
    examplesSelect.value = currentExample && getCode() === currentExample.code ? currentExample.file : "";
  }

  async function useExample(file) {
    const code = await loadExample(file);
    currentExample = { file, code };
    return code;
  }

  function populateExamples() {
    const custom = document.createElement("option");
    custom.value = "";
    custom.textContent = "Custom code";
    custom.hidden = true;
    examplesSelect.appendChild(custom);
    for (const example of EXAMPLES) {
      const option = document.createElement("option");
      option.value = example.file;
      option.textContent = example.name;
      examplesSelect.appendChild(option);
    }
    examplesSelect.addEventListener("change", async () => {
      setCode(await useExample(examplesSelect.value));
      syncExampleSelection();
      runNow();
    });
  }

  document.getElementById("share").addEventListener("click", async () => {
    const link = `${location.origin}${location.pathname}#code=${encodeURIComponent(encode(getCode()))}`;
    history.replaceState(null, "", link);
    try {
      await navigator.clipboard.writeText(link);
      setStatus("Link copied to the clipboard", "good");
    } catch (error) {
      setStatus("Link is in the address bar", "good");
    }
  });

  // ---------------------------------------------------------------------------------------------------------
  // Editor
  // ---------------------------------------------------------------------------------------------------------

  let fallbackArea = null;

  function getCode() {
    return editor ? editor.getValue() : fallbackArea ? fallbackArea.value : "";
  }

  function setCode(code) {
    if (editor) {
      editor.setValue(code);
    } else if (fallbackArea) {
      fallbackArea.value = code;
    }
  }

  function codeChanged() {
    syncExampleSelection();
    if (!autoRun.checked) {
      return;
    }
    clearTimeout(runTimer);
    runTimer = setTimeout(runNow, RUN_DELAY_MS);
  }

  function createFallbackEditor(code) {
    fallbackArea = document.createElement("textarea");
    fallbackArea.spellcheck = false;
    fallbackArea.value = code;
    fallbackArea.addEventListener("input", codeChanged);
    fallbackArea.addEventListener("keydown", (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === "s") {
        event.preventDefault();
        runNow();
      }
    });
    document.getElementById("editor").appendChild(fallbackArea);
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.onload = resolve;
      script.onerror = () => reject(new Error(`Could not load ${src}`));
      document.head.appendChild(script);
    });
  }

  // Monaco is loaded after the .NET runtime has started: its AMD loader defines a global `define` that would
  // otherwise change how other scripts on the page register themselves.
  async function createMonacoEditor(code) {
    window.MonacoEnvironment = {
      getWorkerUrl: () => `data:text/javascript;charset=utf-8,${encodeURIComponent(
        `self.MonacoEnvironment = { baseUrl: "${MONACO_BASE}/" }; importScripts("${MONACO_BASE}/vs/base/worker/workerMain.js");`)}`,
    };
    await loadScript(`${MONACO_BASE}/vs/loader.min.js`);
    window.require.config({ paths: { vs: `${MONACO_BASE}/vs` } });
    await new Promise((resolve, reject) => window.require(["vs/editor/editor.main"], resolve, reject));

    const declarations = await (await fetch("playground/evergine.d.ts")).text();
    monaco.languages.typescript.javascriptDefaults.setCompilerOptions({
      target: monaco.languages.typescript.ScriptTarget.ES2020,
      allowNonTsExtensions: true,
      checkJs: false,
    });
    monaco.languages.typescript.javascriptDefaults.addExtraLib(declarations, "file:///evergine.d.ts");

    const host = document.getElementById("editor");
    const fallbackValue = fallbackArea ? fallbackArea.value : code;
    host.innerHTML = "";
    fallbackArea = null;

    editor = monaco.editor.create(host, {
      value: fallbackValue,
      language: "javascript",
      theme: "vs-dark",
      automaticLayout: true,
      minimap: { enabled: false },
      fontSize: 13,
      tabSize: 2,
      scrollBeyondLastLine: false,
    });
    editor.onDidChangeModelContent(codeChanged);
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, runNow);
  }

  // ---------------------------------------------------------------------------------------------------------
  // Running
  // ---------------------------------------------------------------------------------------------------------

  function runNow() {
    clearTimeout(runTimer);
    if (!engineRunning) {
      return;
    }
    consolePanel.textContent = "";
    setStatus("Running…");
    Evergine.run(getCode());
  }

  document.getElementById("run").addEventListener("click", runNow);

  // ---------------------------------------------------------------------------------------------------------
  // Engine start-up and canvas size
  // ---------------------------------------------------------------------------------------------------------

  function sizeCanvas() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.max(1, Math.floor(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.floor(canvas.clientHeight * ratio));
    if (canvas.width === width && canvas.height === height) {
      return false;
    }
    canvas.width = width;
    canvas.height = height;
    return true;
  }

  new ResizeObserver(() => {
    if (sizeCanvas() && engineRunning) {
      DotNet.invokeMethod(ASSEMBLY, `${ASSEMBLY}.Program:UpdateCanvasSize`, CANVAS_ID);
    }
  }).observe(document.getElementById("stage"));

  function setupSplitter() {
    const splitter = document.getElementById("splitter");
    const viewport = document.getElementById("viewport");
    splitter.addEventListener("pointerdown", (event) => {
      splitter.setPointerCapture(event.pointerId);
      const move = (e) => {
        const percent = Math.min(80, Math.max(20, (e.clientX / window.innerWidth) * 100));
        viewport.style.flexBasis = `${percent}%`;
      };
      const up = () => {
        splitter.removeEventListener("pointermove", move);
        splitter.removeEventListener("pointerup", up);
      };
      splitter.addEventListener("pointermove", move);
      splitter.addEventListener("pointerup", up);
    });
  }

  // assets.js is generated with URLs from the root of the site ("/Content/..."), which only works when the page
  // is served from the root. Relative to the page, it also works from a subfolder such as GitHub Pages gives.
  function makeAssetUrlsRelative() {
    if (typeof assets === "undefined") {
      return;
    }
    for (const asset of assets) {
      asset.url = asset.url.replace(/^\//, "");
    }
  }

  function assetsReady() {
    if (typeof areAllAssetsLoaded !== "function") {
      return true;
    }
    if (typeof startAssetsDownloadIfNeeded === "function") {
      startAssetsDownloadIfNeeded();
    }
    return areAllAssetsLoaded();
  }

  async function waitForAssets() {
    while (!assetsReady()) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }

  // Keys the camera uses would otherwise scroll the page or move the focus out of the canvas.
  const swallowed = new Set(["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "PageUp", "PageDown"]);
  canvas.addEventListener("keydown", (event) => swallowed.has(event.code) && event.preventDefault());
  canvas.addEventListener("mousedown", () => canvas.focus());

  // Nothing is kept between visits: the page always opens on the first example, unless a shared link brings
  // its own code.
  async function initialCode() {
    return codeFromLink() || useExample(EXAMPLES[0].file);
  }

  async function boot() {
    populateExamples();
    setupSplitter();

    const initial = await initialCode();
    createFallbackEditor(initial);
    syncExampleSelection();

    if (typeof isWebGL2Supported === "function" && !isWebGL2Supported()) {
      setStatus("This browser does not support WebGL 2.", "bad");
      return;
    }

    setStatus("Starting the .NET runtime…");
    await Blazor.start();

    setStatus("Loading content…");
    makeAssetUrlsRelative();
    await waitForAssets();

    sizeCanvas();
    const module = (Blazor.runtime && Blazor.runtime.Module) || window.Module;
    if (module) {
      module.canvas = canvas;
    }

    setStatus("Starting Evergine…");
    DotNet.invokeMethod(ASSEMBLY, `${ASSEMBLY}.Program:Run`, CANVAS_ID);

    try {
      await createMonacoEditor(initial);
    } catch (error) {
      console.warn("The code editor could not be loaded; using a plain text area.", error);
    }
  }

  window.addEventListener("error", (event) => {
    if (!/ResizeObserver loop/.test(event.message)) {
      setStatus("Failed: " + event.message, "bad");
    }
  });
  boot().catch((error) => setStatus("Failed: " + error.message, "bad"));
})();
