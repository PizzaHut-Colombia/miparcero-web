import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, HardHat, Radio, LogOut, ShieldAlert, Building2, Cpu } from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import ObraPinGate from "../components/ObraPinGate";
import ObraPhasesCard from "../components/ObraPhasesCard";
import ObraLogsCard from "../components/ObraLogsCard";
import ObraResourcesCard from "../components/ObraResourcesCard";

export default function ConstructionDashboardPage() {
  const [userSession, setUserSession] = useState(null); // { pin, name, role, permiso, fase_id, obra_id, arl_vigente }
  const [selectedFaseId, setSelectedFaseId] = useState(null);
  const [selectedObraId, setSelectedObraId] = useState(1);

  const [obras, setObras] = useState([]);
  const [fases, setFases] = useState([]);
  const [materiales, setMateriales] = useState([]);
  const [equipo, setEquipo] = useState([]);
  const [registros, setRegistros] = useState([]);
  const [cotizaciones, setCotizaciones] = useState([]);
  const [contratos, setContratos] = useState([]);
  const [jornales, setJornales] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAllData = async () => {
    if (!supabase) return setLoading(false);
    const [oRes, fRes, mRes, eRes, rRes, cRes, contRes, jorRes] = await Promise.all([
      supabase.from("obras").select("*").order("id"),
      supabase.from("obra_fases").select("*").order("id"),
      supabase.from("obra_materiales").select("*").order("id"),
      supabase.from("obra_equipo").select("id,name,phone,role,specialty,permiso,fase_id,obra_id,arl_vigente,activo,documento_id").order("id"),
      supabase.from("obra_registros").select("*").order("id", { ascending: false }).limit(50),
      supabase.from("obra_cotizaciones").select("*").order("id", { ascending: false }).limit(15),
      supabase.from("obra_contratos").select("*").order("id", { ascending: false }),
      supabase.from("obra_jornales").select("*").order("id", { ascending: false }).limit(30),
    ]);

    if (oRes.data) setObras(oRes.data);
    if (fRes.data) setFases(fRes.data);
    if (mRes.data) setMateriales(mRes.data);
    if (eRes.data) setEquipo(eRes.data);
    if (rRes.data) setRegistros(rRes.data);
    if (cRes.data) setCotizaciones(cRes.data);
    if (contRes.data) setContratos(contRes.data);
    if (jorRes.data) setJornales(jorRes.data);
    setLoading(false);
  };

  useEffect(() => {
    if (!userSession || !supabase) return;
    // Si es maestro con fase asignada, iniciar filtrado en su fase
    if ((userSession.permiso === "maestro" || userSession.permiso === "submaestro") && userSession.fase_id) {
      setSelectedFaseId(userSession.fase_id);
    }
    loadAllData();
    const channel = supabase
      .channel("obra-realtime-v2")
      .on("postgres_changes", { event: "*", schema: "public" }, loadAllData)
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [userSession]);

  // Helper centralizado para llamar a /api/obra-admin con el PIN de la sesión actual
  const handleAdminAction = async (action, payload) => {
    const res = await fetch("/api/obra-admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: userSession.pin, action, payload }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      alert(data.error || "No se pudo completar la operación.");
      return false;
    }
    await loadAllData();
    return true;
  };

  if (!userSession) return <ObraPinGate onUnlock={setUserSession} />;

  // Matriz de permisos por rol
  const role = userSession.permiso; // 'superadmin' | 'ingeniero' | 'inversionista' | 'maestro' | 'submaestro'
  const isSuperAdmin = role === "superadmin";
  const isDirector = isSuperAdmin || role === "ingeniero";
  const isInversionista = role === "inversionista";
  const canSeeMoney = isDirector || isInversionista; // Maestros NO ven cifras en $ COP

  // Filtrado dinámico según la fase seleccionada
  const filteredRegistros = selectedFaseId
    ? registros.filter((r) => (r.fase_id || r.fase) === selectedFaseId)
    : registros;

  const filteredMateriales = selectedFaseId
    ? materiales.filter((m) => !m.fase_id || m.fase_id === "General" || m.fase_id === selectedFaseId)
    : materiales;

  const filteredContratos = selectedFaseId
    ? contratos.filter((c) => c.fase_id === selectedFaseId)
    : contratos;

  const filteredJornales = selectedFaseId
    ? jornales.filter((j) => j.fase_id === selectedFaseId)
    : jornales;

  const totalTokensProyecto = registros.reduce((acc, r) => acc + (Number(r.tokens_usados) || 0), 0);
  const currentObra = obras.find((o) => Number(o.id) === Number(selectedObraId)) || {
    nombre: "Conjunto Residencial Mirador del Magdalena",
    ubicacion: "Flandes, Tolima",
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      {/* Barra superior de estado en tiempo real y perfil activo */}
      <div className="border-b border-amber-500/20 bg-amber-950/20 px-4 py-2.5 text-center text-xs text-amber-200">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Radio className="h-3.5 w-3.5 animate-pulse text-emerald-400" />
            WhatsApp Cloud API + Supabase Realtime • Usuario: <strong>{userSession.name}</strong> ({role.toUpperCase()})
          </span>

          {isSuperAdmin && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/40 bg-violet-500/15 px-3 py-0.5 text-[11px] font-bold text-violet-200">
              <Cpu className="h-3.5 w-3.5 text-violet-400" />
              Tokens IA Proyecto: {totalTokensProyecto.toLocaleString("es-CO")}
            </span>
          )}
        </div>
      </div>

      {/* Alerta SST si el usuario conectado tiene ARL vencida */}
      {userSession.arl_vigente === false && (
        <div className="bg-rose-600/20 border-b border-rose-500/40 px-4 py-2 text-center text-xs font-bold text-rose-200">
          <ShieldAlert className="mr-1.5 inline h-4 w-4 text-rose-400" />
          Atención SST: Tu planilla de seguridad social / ARL figura pendiente de actualización.
        </div>
      )}

      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6">
        {/* Encabezado de Obra + Selector Multi-Obra para SuperAdmin */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-5">
          <div>
            <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white">
              <ArrowLeft className="h-3.5 w-3.5" /> Volver a MIPARCERO.
            </Link>

            <div className="mt-1.5 flex flex-wrap items-center gap-3">
              <h1 className="flex items-center gap-2 text-2xl font-extrabold text-white">
                <HardHat className="h-6 w-6 text-amber-400" />
                {currentObra.nombre}
              </h1>

              {isSuperAdmin && obras.length > 1 && (
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs">
                  <Building2 className="h-3.5 w-3.5 text-amber-400" />
                  <select
                    value={selectedObraId}
                    onChange={(e) => setSelectedObraId(Number(e.target.value))}
                    className="bg-transparent font-bold text-amber-300 focus:outline-none"
                  >
                    {obras.map((ob) => (
                      <option key={ob.id} value={ob.id} className="bg-zinc-900 text-white">
                        {ob.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <p className="text-xs text-zinc-400">
              {currentObra.ubicacion} • Control Ejecutivo de Obra, Mano de Obra y Facturación IA
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setUserSession(null);
              setSelectedFaseId(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-300 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" /> Bloquear / Cambiar PIN
          </button>
        </div>

        {/* KPIs y Tarjetas Interactivas de Avance por Fase */}
        <ObraPhasesCard
          fases={fases}
          registrosCount={filteredRegistros.length}
          canSeeMoney={canSeeMoney}
          loading={loading}
          selectedFaseId={selectedFaseId}
          onSelectFase={setSelectedFaseId}
        />

        {/* Grid Principal: Bitácora/Facturas (Izquierda) + Recursos/Mano de Obra/Admin (Derecha) */}
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <ObraLogsCard
            registros={filteredRegistros}
            isDirector={isDirector}
            canSeeUnitCosts={canSeeMoney}
            onAuditRegistro={(id, payload) => handleAdminAction("audit_registro", { id, ...payload })}
          />

          <div className="lg:col-span-7">
            <ObraResourcesCard
              role={role}
              isSuperAdmin={isSuperAdmin}
              isDirector={isDirector}
              canSeeMoney={canSeeMoney}
              fases={fases}
              obras={obras}
              selectedFaseId={selectedFaseId}
              materiales={filteredMateriales}
              contratos={filteredContratos}
              jornales={filteredJornales}
              equipo={equipo}
              cotizaciones={cotizaciones}
              onAdminAction={handleAdminAction}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
