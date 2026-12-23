import { useEffect, useRef, useState } from "react";
import { parseWorld, type WorldSimulation } from "../lib/worldSimulation";
import { simulateWorld } from "../lib/world";
import { worldArchive, worldCategories, worldSnapshot, type WorldCategory } from "../lib/worldExport";
import { all as common, archive, categories, snapshot, type Category } from "../lib/export";
import { parseSimulation, type Simulation } from "../lib/simulation";
import { solve } from "../lib/market";
import { renderGraph } from "../../charting/utils/exportGraph";

function download(blob: Blob, name: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "marketlab-" + name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

export function FileDialogs({
  sim, real, world, restoreWorld,
  restore,
}: {
  real:boolean;
  world?:WorldSimulation;
  restoreWorld:(value:WorldSimulation)=>void;
  sim: Simulation;
  restore: (value: Simulation) => void;
}) {
  const all:WorldCategory[]=real ? Object.keys(worldCategories) as WorldCategory[] : common;
  const dialog = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState("");
  const [format, setFormat] = useState("CSV");
  const [selected, setSelected] = useState(all);
  const [scale, setScale] = useState(2);
  const [preview, setPreview] = useState("");
  const [pending, setPending] = useState<Simulation | WorldSimulation>();
  const [error, setError] = useState("");
  const request = useRef(0);
  const importing = mode === "Import";
  const png = format === "PNG";
  const csv = format === "CSV";
  const choices=csv ? all : all.filter(k=>k!=="sources" && k!=="assumptions");
  const activeChoices=selected.filter(k=>choices.includes(k));
  const groups=selected.filter((k):k is Category=>k in categories);
  const files = [
    selected.includes("curves") ? "marketlab-graph.csv" : "",
    groups.some((k) => k !== "curves") ? "marketlab-metrics.csv" : "",
    ...selected.filter(k=>!(k in categories)).map(k=>"marketlab-"+k+".csv"),
  ].filter(Boolean);
  useEffect(() => {
    setError("");
    if (mode !== "Export" || !png) return;
    let active = true,
      url = "";
    setPreview("");
    renderGraph(scale, document.querySelector<HTMLElement>(real ? ".world .canvas" : "main:not(.world) .canvas")!)
      .then((blob) => {
        if (active) {
          url = URL.createObjectURL(blob);
          setPreview(url);
        }
      })
      .catch(() => {
        if (active)
          setError(
            "PNG rendering failed. Try a lower resolution or another browser.",
          );
      });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [mode, png, scale, real]);

  async function read(file?: File) {
    if (!file) return;
    const id = ++request.current;
    setPending(undefined);
    setError("");
    try {
      if (!file.name.toLowerCase().endsWith(".json") || file.size > 5_000_000)
        throw Error("Choose a JSON simulation under 5 MB.");
      const value = (real ? parseWorld : parseSimulation)(await file.text());
      if (id === request.current) setPending(value);
    } catch (e) {
      if (id === request.current) setError((e as Error).message);
    }
  }
  function submit() {
    try {
      if (importing) {
        if (!pending) return;
        if ("row" in pending) restoreWorld(pending); else restore(pending);
      } else if (png) {
        const link = document.createElement("a");
        link.href = preview;
        link.download = "marketlab-graph.png";
        link.click();
      } else {
        if (real && !world) return;
        if (csv) {
          const zip = real && world
            ? worldArchive(world, selected)
            : archive(snapshot(sim, groups));
          download(new Blob([new Uint8Array(zip)], { type: "application/zip" }), "data.zip");
        } else {
          const data = real && world ? worldSnapshot(world, selected) : snapshot(sim, groups);
          download(
            new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
            "simulation.json",
          );
        }
      }
      dialog.current?.close();
    } catch {
      setError("Unable to prepare this file. Please try again.");
    }
  }
  const market = pending && solve(pending.scenario, "row" in pending ? pending.row : undefined);
  return (
    <>
      {["Import", "Export"].map((action) => (
        <button
          key={action}
          disabled={real && action==="Export" && (!world || !simulateWorld(world).valid)}
          aria-label={action}
          title={action}
          onClick={() => {
            setMode(action);
            dialog.current?.showModal();
          }}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M3 15v6h18v-6" />
            <path
              d={
                action === "Import"
                  ? "M12 16V3m-6 6 6-6 6 6"
                  : "M12 3v13m-6-6 6 6 6-6"
              }
            />
          </svg>
          {action}
        </button>
      ))}
      <dialog
        ref={dialog}
        className="fileDialog"
        aria-labelledby="fileTitle"
        onClose={() => {
          request.current++;
          setMode("");
          setPending(undefined);
          setPreview("");
        }}
      >
        <h2 id="fileTitle">{mode} simulation</h2>
        {importing ? (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              read(e.dataTransfer.files[0]);
            }}
          >
            <label className="drop">
              Drop a MarketLab JSON file here or choose a file
              <input
                type="file"
                accept=".json"
                onChange={(e) => {
                  read(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            {pending && market && (
              <p>
                {"row" in pending && <>{pending.row.market} · US {pending.row.year} · Baseline ${pending.row.price} per {pending.row.unit}, {pending.row.quantity} million {pending.row.unit}s · Elasticities {pending.row.demand}, {pending.row.supply}<br/></>}
                Replace the current graph with {pending.trade?.open
                  ? `an open economy (world price $${pending.trade.worldPrice}, tariff $${pending.trade.tariff}${pending.trade.quotaEnabled ? `, quota ${pending.trade.quota} units` : ""}),`
                  : "a closed economy,"} {pending.display.theme} mode and{" "}
                {pending.policy?.kind ?? "no intervention"}{" "}
                {pending.policy &&
                  "$" +
                    ("price" in pending.policy
                      ? pending.policy.price
                      : pending.policy.amount)}
                ?
                <br />
                Demand and supply shifts {pending.scenario.demandShift},{" "}
                {pending.scenario.supplyShift}
                <br />
                Elasticities {pending.scenario.demandElasticity.toFixed(
                  2,
                )}, {pending.scenario.supplyElasticity.toFixed(2)}
                <br />
                Equilibrium ${market.price.toFixed(2)} at{" "}
                {market.quantity.toFixed(2)} units
              </p>
            )}
          </div>
        ) : (
          <>
            <div className="modes">
              {["CSV", "PNG", "JSON"].map((f) => (
                <button
                  key={f}
                  aria-pressed={format === f}
                  onClick={() => setFormat(f)}
                >
                  {f}
                </button>
              ))}
            </div>
            {png ? (
              <>
                <p>Current graph with visible overlays and zoom.</p>
                <label>
                  Resolution{" "}
                  <select
                    value={scale}
                    onChange={(e) => setScale(+e.target.value)}
                  >
                    <option value="1">Standard · 1×</option>
                    <option value="2">High · 2×</option>
                    <option value="4">Ultra · 4×</option>
                  </select>
                </label>
                {preview && (
                  <figure>
                    <img
                      src={preview}
                      alt="Graph preview"
                      onLoad={(e) => {
                        const img = e.currentTarget;
                        img.nextElementSibling!.textContent =
                          img.naturalWidth + " × " + img.naturalHeight + " px";
                      }}
                    />
                    <figcaption />
                  </figure>
                )}
              </>
            ) : (
              <>
                <p>
                  {csv
                    ? "Numerical data for Excel, Google Sheets and Python."
                    : "JSON always includes the settings needed to restore this graph. Choose optional data below."}
                </p>
                {real && !csv && <p>Bundled sources, baseline and modeling assumptions are always included.</p>}
                <div className="exportActions">
                  <span aria-live="polite">
                    {activeChoices.length} of {choices.length} selected
                  </span>
                  <button
                    disabled={activeChoices.length === choices.length}
                    onClick={() => setSelected(all)}
                  >
                    Select all
                  </button>
                  <button
                    disabled={!activeChoices.length}
                    onClick={() => setSelected([])}
                  >
                    Clear all
                  </button>
                </div>
                <fieldset className="exportChoices">
                  <legend className="sr-only">Include in export</legend>
                  {choices.map((key: WorldCategory) => (
                    <label key={key}>
                      <input
                        type="checkbox"
                        checked={selected.includes(key)}
                        onChange={(e) =>
                          setSelected(
                            e.target.checked
                              ? [...selected, key]
                              : selected.filter((k) => k !== key),
                          )
                        }
                      />
                      {worldCategories[key]}
                    </label>
                  ))}
                </fieldset>
                <div aria-live="polite">
                  {csv && !files.length ? (
                    <p>Select at least one category to download a ZIP.</p>
                  ) : (
                    <>
                      <b>{csv ? "Files in ZIP" : "Simulation file"}</b>
                      {(csv ? files : ["marketlab-simulation.json"]).map(
                        (file) => (
                          <p key={file}>{file}</p>
                        ),
                      )}
                    </>
                  )}
                </div>
              </>
            )}
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <footer className="flex justify-end gap-3">
          <button onClick={() => dialog.current?.close()}>Cancel</button>
          <button
            disabled={
              importing ? !pending : png ? !preview : csv && !files.length
            }
            onClick={submit}
          >
            {importing ? "Import" : "Download " + (csv ? "ZIP" : format)}
          </button>
        </footer>
      </dialog>
    </>
  );
}
