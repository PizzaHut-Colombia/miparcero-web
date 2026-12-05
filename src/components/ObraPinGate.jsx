import { useState } from "react";
import { Lock, ShieldCheck, HardHat } from "lucide-react";

export default function ObraPinGate({ onUnlock }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (pin === "2026") {
      onUnlock("ingeniero");
    } else if (pin === "1111") {
      onUnlock("inversionista");
    } else {
      setError("PIN incorrecto. Usa 2026 (Ingeniero) o 1111 (Socio/Inversionista).");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#09090b] px-4 text-zinc-100">
      <div className="w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-900/70 p-7 shadow-2xl">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
          <HardHat className="h-6 w-6" />
        </div>

        <h1 className="mt-4 text-center text-xl font-extrabold text-white">
          Control Ejecutivo de Obra • Tiempo Real
        </h1>
        <p className="mt-1.5 text-center text-xs text-zinc-400">
          Conjunto Residencial Mirador del Magdalena • Flandes, Tolima
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-300">
              Ingresa tu PIN de acceso asignado
            </label>
            <div className="relative mt-1.5">
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-zinc-500" />
              <input
                type="password"
                maxLength={6}
                placeholder="••••"
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  setError("");
                }}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-10 pr-4 text-center text-base font-bold tracking-[0.4em] text-white focus:border-amber-500 focus:outline-none"
              />
            </div>
            {error && <p className="mt-2 text-xs text-rose-400">{error}</p>}
          </div>

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 py-3 text-xs font-extrabold text-zinc-950 shadow-lg shadow-amber-500/20 transition hover:brightness-110"
          >
            <ShieldCheck className="h-4 w-4" /> Desbloquear Tablero en Vivo
          </button>
        </form>

        <div className="mt-5 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3 text-[11px] text-zinc-400">
          <p>• PIN <strong>2026</strong>: Dirección de Obra (Costos, Facturas, Inventario y Equipo)</p>
          <p className="mt-1">• PIN <strong>1111</strong>: Socio / Inversionista (Avance físico sin costos internos)</p>
        </div>
      </div>
    </div>
  );
}
