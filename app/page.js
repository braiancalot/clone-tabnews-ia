"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Waveform from "../components/Waveform";
import { copyText, downloadBlob, playSamples } from "../lib/browser";
import { DEFAULT_SETTINGS, SAMPLE_RATE, STYLES, clamp, genes, synthesize, toWav } from "../lib/synth";

const SLIDERS = [
  { key: "volume", label: "Volume", hint: "baixo ↔ alto", min: 10, max: 100, step: 5 },
  { key: "pitch", label: "Tom", hint: "grave ↔ agudo", min: -12, max: 12, step: 1 },
  { key: "duration", label: "Duração", hint: "curta ↔ longa", min: 60, max: 180, step: 5 },
  { key: "echo", label: "Eco", hint: "seco ↔ distante", min: 0, max: 100, step: 5 },
  { key: "brightness", label: "Brilho", hint: "suave ↔ brilhante", min: 0, max: 100, step: 5 },
];

const randomSeeds = () => Array.from({ length: 6 }, () => String(1 + Math.floor(Math.random() * 99998)));
const formatSeconds = (samples) => (samples.length / SAMPLE_RATE).toFixed(1).replace(".", ",") + " s";

function readHash() {
  const m = /^#([a-z]+)-(\d+(?:\.\d+)*)~(-?\d+)~(\d+)~(\d+)~(\d+)(?:~(\d+))?$/.exec(location.hash);
  if (!m || !STYLES[m[1]]) return null;
  return {
    style: m[1],
    path: m[2],
    settings: {
      pitch: clamp(+m[3], -12, 12),
      duration: clamp(+m[4], 60, 180),
      echo: clamp(+m[5], 0, 100),
      brightness: clamp(+m[6], 0, 100),
      volume: m[7] ? clamp(+m[7], 10, 100) : DEFAULT_SETTINGS.volume,
    },
  };
}

function buildPrompt(fileName) {
  return `Troque o som de notificação do meu Claude Code. Estou no Windows.

Baixei o som em "%USERPROFILE%\\Downloads\\${fileName}". Por favor:

1. Copie esse arquivo para "%USERPROFILE%\\.claude\\sounds\\notificacao.wav", criando a pasta se precisar e substituindo o som anterior, se houver. Se não encontrar o arquivo, procure o .wav mais recente com nome parecido em Downloads, porque o navegador pode ter acrescentado um número ao nome. Se ainda assim não encontrar, me pergunte onde ele está.
2. Em "%USERPROFILE%\\.claude\\settings.json", configure os hooks Stop e Notification para rodar o comando abaixo, com "async": true, trocando CAMINHO pelo caminho completo do notificacao.wav:
   powershell.exe -NoProfile -Command "(New-Object Media.SoundPlayer 'CAMINHO').PlaySync()"
   Preserve tudo o que já existe no arquivo, inclusive outros hooks. Se já houver um hook de som destes, atualize-o em vez de duplicar.
3. Rode o comando uma vez para eu ouvir e confirmar que funcionou. Depois me diga se preciso reiniciar o Claude Code.`;
}

function SeedCard({ style, path, index, selected, playKey, onPick }) {
  const samples = useMemo(() => synthesize(genes(style, path), DEFAULT_SETTINGS), [style, path]);
  return (
    <button type="button" className="seed" aria-pressed={selected} aria-label={`Ouvir toque ${index + 1}`} onClick={() => onPick(path)}>
      <Waveform samples={samples} playKey={playKey} width={480} height={144} />
      <span className="seed-footer"><b>▶ Toque {index + 1}</b><span>{formatSeconds(samples)}</span></span>
    </button>
  );
}

// React's onChange fires on every move; the native "change" event fires only when the slider is released.
function Slider({ label, hint, onRelease, ...input }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    el.addEventListener("change", onRelease);
    return () => el.removeEventListener("change", onRelease);
  }, [onRelease]);
  return (
    <label className="setting">
      <span className="setting-label"><b>{label}</b><span>{hint}</span></span>
      <input ref={ref} type="range" {...input} />
    </label>
  );
}

export default function Home() {
  const [style, setStyle] = useState("sino");
  const [seeds, setSeeds] = useState([]);
  const [path, setPath] = useState(null);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [playback, setPlayback] = useState(null);
  const [notice, setNotice] = useState("");
  const promptDetails = useRef(null);
  const promptField = useRef(null);

  const samples = useMemo(() => path && synthesize(genes(style, path), settings), [style, path, settings]);
  const s = settings;
  const code = `${style}-${path}`;
  // The settings go into the name so an edited version is not mistaken for an earlier download.
  const fileName = `toque-${code.replaceAll(".", "-")}_${s.pitch}_${s.duration}_${s.echo}_${s.brightness}_${s.volume}.wav`;
  const prompt = buildPrompt(fileName);

  useEffect(() => {
    const saved = readHash();
    if (saved) {
      setStyle(saved.style);
      choose(saved.path, saved.settings);
    }
    setSeeds(randomSeeds());
  }, []);

  useEffect(() => {
    if (path) history.replaceState(null, "", `#${code}~${s.pitch}~${s.duration}~${s.echo}~${s.brightness}~${s.volume}`);
  }, [path, code, s]);

  useEffect(() => {
    if (playback && samples) return playSamples(samples);
  }, [playback]); // eslint-disable-line react-hooks/exhaustive-deps

  const play = (card = null) => setPlayback((p) => ({ id: (p?.id ?? 0) + 1, card }));

  function choose(nextPath, nextSettings) {
    setPath(nextPath);
    setSettings(nextSettings);
    setNotice("");
  }

  function showSeeds(paths) {
    setPlayback(null);
    setSeeds(paths);
  }

  async function copyPrompt() {
    let ok = false;
    try { ok = await copyText(prompt); } catch {}
    if (!ok) {
      promptDetails.current.open = true;
      promptField.current.select();
    }
    return ok;
  }

  async function download() {
    const copied = copyPrompt();
    downloadBlob(toWav(samples), fileName);
    setNotice(await copied
      ? "Pronto! Agora cole no Claude Code e envie."
      : "Som baixado. Copie o prompt abaixo com Ctrl+C e cole no Claude Code.");
  }

  async function copyOnly() {
    setNotice(await copyPrompt()
      ? "Prompt copiado. Agora cole no Claude Code e envie."
      : "Copie o prompt abaixo com Ctrl+C e cole no Claude Code.");
  }

  function showSimilar() {
    const children = Array.from({ length: 5 }, () => `${path}.${1 + Math.floor(Math.random() * 998)}`);
    showSeeds([path, ...children]);
  }

  return (
    <div className="page">
      <header>
        <h1>Escolha um toque <span>menos irritante</span> para o seu Claude Code</h1>
      </header>

      <div className="workbench">
        <main>
          <section>
            <div className="step-header">
              <h2><span>1</span> Clique para ouvir</h2>
              <button className="button" type="button" onClick={() => showSeeds(randomSeeds())}>Outros toques</button>
            </div>
            <fieldset className="styles">
              <legend>Tipo de som</legend>
              {Object.entries(STYLES).map(([id, { name }]) => (
                <label key={id} className="style-option">
                  <input
                    type="radio"
                    name="style"
                    value={id}
                    checked={id === style}
                    onChange={() => { setStyle(id); showSeeds(randomSeeds()); }}
                  />
                  <span className="style-pill">{name}</span>
                </label>
              ))}
            </fieldset>
            <div className="seeds">
              {seeds.map((seed, i) => (
                <SeedCard
                  key={`${style}-${seed}`}
                  style={style}
                  path={seed}
                  index={i}
                  selected={seed === path}
                  playKey={playback?.card === seed ? playback.id : null}
                  onPick={(p) => { choose(p, DEFAULT_SETTINGS); play(p); }}
                />
              ))}
            </div>
          </section>
        </main>

        <aside className="panel" aria-label="Som escolhido">
          {!samples ? (
            <div className="panel-empty">
              <p>Nenhum toque escolhido</p>
              <p>Clique em um toque para ouvir.</p>
            </div>
          ) : (
            <>
              <div className="block">
                <div className="panel-header">
                  <p className="panel-name">{STYLES[style].name}</p>
                  <span className="code">{formatSeconds(samples)}</span>
                </div>
                <Waveform samples={samples} playKey={playback?.id} width={640} height={184} />
                <div className="actions">
                  <button className="button primary" type="button" onClick={() => play()}>Tocar de novo</button>
                  <button className="button" type="button" onClick={showSimilar}>Mais parecidos</button>
                </div>
              </div>

              <div className="block">
                <h2><span>2</span> Deixe do seu jeito</h2>
                {SLIDERS.map(({ key, ...slider }) => (
                  <Slider
                    key={key}
                    {...slider}
                    value={settings[key]}
                    onChange={(e) => setSettings({ ...settings, [key]: Number(e.target.value) })}
                    onRelease={() => play()}
                  />
                ))}
                <button className="button subtle" type="button" onClick={() => { choose(path, DEFAULT_SETTINGS); play(); }}>
                  Voltar ao som original
                </button>
              </div>

              <div className="block">
                <h2><span>3</span> Instale no Claude Code</h2>
                <p className="hint">O botão baixa o som e copia o prompt. Depois é só colar no Claude Code e enviar.</p>
                <button className="button primary wide" type="button" onClick={download}>Baixar som e copiar prompt</button>
                <p className="notice" role="status">{notice}</p>
                <details ref={promptDetails}>
                  <summary>Ver o prompt</summary>
                  <textarea ref={promptField} readOnly value={prompt} aria-label="Prompt para colar no Claude Code" />
                  <button className="button wide" type="button" onClick={copyOnly}>Copiar só o prompt</button>
                </details>
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
