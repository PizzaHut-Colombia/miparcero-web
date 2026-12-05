import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, HardHat, Radio, LogOut } from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import ObraPinGate from "../components/ObraPinGate";
import ObraPhasesCard from "../components/ObraPhasesCard";
import ObraLogsCard from "../components/ObraLogsCard";
import ObraResourcesCard from "../components/ObraResourcesCard";

export default function ConstructionDashboardPage() {
  const [roleAccess, setRoleAccess] = useState(null);
  const [fases, setFases] = useState([]);
  const [materiales, setMateriales] = useState([]);
  const [equipo, setEquipo] = useState([]);
  const [registros, setRegistros] = useState([]);
  const [cotizaciones, setCotizaciones] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAllData = async () => {
    if (!supabase) return setLoading(false);
    const [fRes, mRes, eRes, rRes, cRes] = await Promise.all([
      supabase.from("obra_fases").select("*").order("id"),
      supabase.from("obra_materiales").select("*").order("id"),
      supabase.from("obra_equipo").select("*").order("id"),
      supabase.from("obra_registros").select("*").order("id", { ascending: false }).limit(20),
      supabase.from("obra_cotizaciones").select("*").order("id", { ascending: false }).limit(10),
    ]);
    if (fRes.data) setFases(fRes.data);
    if (mRes.data) setMateriales(mRes.data);
    if (eRes.data) setEquipo(eRes.data);
    if (rRes.data) setRegistros(rRes.data);
    if (cRes.data) setCotizaciones(cRes.data);
    setLoading(false);
  };

  useEffect(() => {
    if (!roleAccess || !supabase) return;
    loadAllData();
    const channel = supabase
      .channel("obra-realtime")
      .on("postgres_changes", { event: "*", schema: "public" }, loadAllData)
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [roleAccess]);

  const handleSaveMaterial = async (id, updates) => {
    await fetch("/api/obra-admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: "2026", action: "update_material", payload: { id, ...updates } }),
    });
    await loadAllData();
  };

  if (!roleAccess) return <ObraPinGate onUnlock={setRoleAccess} />;
  const isDirector = roleAccess === "ingeniero";

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      <div className="border-b border-amber-500/20 bg-amber-950/20 px-4 py-2.5 text-center text-xs text-amber-200">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <Radio className="h-3.5 w-3.5 animate-pulse text-emerald-400" />
          WhatsApp Cloud API + Supabase Realtime • Perfil: <strong className="uppercase">{roleAccess}</strong>
        </span>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-5">
          <div>
            <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white">
              <ArrowLeft className="h-3.5 w-3.5" /> Volver a MIPARCERO.
            </Link>
            <h1 className="mt-1.5 flex items-center gap-2 text-2xl font-extrabold text-white">
              <HardHat className="h-6 w-6 text-amber-400" />
              Conjunto Residencial Mirador del Magdalena
            </h1>
            <p className="text-xs text-zinc-400">Flandes, Tolima • Control Ejecutivo de Obra y Facturación IA</p>
          </div>

          <button
            type="button"
            onClick={() => setRoleAccess(null)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-300 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" /> Bloquear / Cambiar PIN
          </button>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-12">
            <ObraPhasesCard
              fases={fases}
              registrosCount={registros.length}
              isDirector={isDirector}
              loading={loading}
            />
          </div>
          <ObraLogsCard registros={registros} isDirector={isDirector} />
          {isDirector && (
            <div className="lg:col-span-6">
              <ObraResourcesCard
                materiales={materiales}
                equipo={equipo}
                cotizaciones={cotizaciones}
                onSaveMaterial={handleSaveMaterial}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
