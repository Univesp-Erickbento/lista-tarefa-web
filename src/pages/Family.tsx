import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  buscarFamiliaPorCodigo,
  editarFamilia,
  excluirFamilia,
  listarFamilia,
  listarFamilias,
  vincularFamiliaExistente,
} from "../api/tarefas";
import { NavHeader } from "../components/NavHeader";
import { NewTaskModal } from "../components/NewTaskModal";
import type { Family as FamilyType, User } from "../types";

export function Family() {
  const [membros, setMembros] = useState<User[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [atribuirA, setAtribuirA] = useState<User | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [familias, setFamilias] = useState<FamilyType[]>([]);
  const [vincularRamoAberto, setVincularRamoAberto] = useState(false);
  const [codigoFamilia, setCodigoFamilia] = useState("");
  const [rotuloRamo, setRotuloRamo] = useState("");
  const [familiaEncontrada, setFamiliaEncontrada] = useState<FamilyType | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [familiaEditando, setFamiliaEditando] = useState<FamilyType | null>(null);
  const [nomeEditando, setNomeEditando] = useState("");
  const [enderecoEditando, setEnderecoEditando] = useState("");
  const [rotuloEditando, setRotuloEditando] = useState("");
  const [excluindoId, setExcluindoId] = useState<string | null>(null);
  const [salvandoRamo, setSalvandoRamo] = useState(false);

  useEffect(() => {
    Promise.all([listarFamilia(), listarFamilias()])
      .then(([membrosDaFamilia, familiasDaConta]) => {
        setMembros(membrosDaFamilia);
        setFamilias(familiasDaConta);
      })
      .catch(() => setErro("Não foi possível carregar a família. Verifique se o backend está rodando."))
      .finally(() => setCarregando(false));
  }, []);

  function mensagemErroAPI(err: any, fallback: string) {
    const dados = err?.response?.data;
    return dados?.mensagem ?? dados?.message ?? dados?.error ?? fallback;
  }

  async function buscarFamilia() {
    const codigo = codigoFamilia.trim().toUpperCase();
    if (!codigo || buscando || salvando) return;
    setErro(null);
    setBuscando(true);
    try {
      const familia = await buscarFamiliaPorCodigo(codigo);
      setFamiliaEncontrada(familia);
    } catch (err: any) {
      setFamiliaEncontrada(null);
      setErro(mensagemErroAPI(err, "Família não encontrada pelo código informado."));
    } finally {
      setBuscando(false);
    }
  }

  async function vincularFamilia() {
    const codigo = codigoFamilia.trim().toUpperCase();
    if (!codigo || salvando) return;

    const familiaPrincipal = familias.find((familia) => familia.tipo === "PRINCIPAL") ?? familias[0];
    if (!familiaPrincipal) {
      setErro("Não foi possível identificar a família principal atual.");
      return;
    }

    if (!familiaEncontrada || familiaEncontrada.codigoConvite.toUpperCase() !== codigo) {
      setErro("Busque e confirme a família pelo código antes de vincular.");
      return;
    }

    setErro(null);
    setSalvando(true);
    try {
      const estrutura = await vincularFamiliaExistente(
        familiaPrincipal.id,
        codigo,
        rotuloRamo.trim() || undefined
      );
      setFamilias([estrutura.familiaPrincipal, ...estrutura.ramos]);
      cancelarVincularRamo();
      setAviso(`Família "${familiaEncontrada.nome}" vinculada com sucesso pelo código ${codigo}.`);
    } catch (err: any) {
      setErro(mensagemErroAPI(err, "Não foi possível vincular esta família. Verifique o código e tente novamente."));
    } finally {
      setSalvando(false);
    }
  }

  function cancelarVincularRamo() {
    setVincularRamoAberto(false);
    setCodigoFamilia("");
    setRotuloRamo("");
    setFamiliaEncontrada(null);
    setErro(null);
  }

  function abrirEdicao(familia: FamilyType) {
    setFamiliaEditando(familia);
    setNomeEditando(familia.nome);
    setEnderecoEditando(familia.endereco ?? "");
    setRotuloEditando(familia.rotuloRamo ?? "");
    setErro(null);
  }

  function cancelarEdicao() {
    setFamiliaEditando(null);
    setNomeEditando("");
    setEnderecoEditando("");
    setRotuloEditando("");
  }

  async function confirmarEdicao() {
    if (!familiaEditando || !nomeEditando.trim() || salvando) return;
    setErro(null);
    setSalvando(true);
    try {
      const atualizada = await editarFamilia(familiaEditando.id, {
        nome: nomeEditando.trim(),
        endereco: enderecoEditando.trim(),
        rotuloRamo: rotuloEditando.trim(),
      });
      setFamilias((atuais) => atuais.map((familia) => (familia.id === atualizada.id ? atualizada : familia)));
      cancelarEdicao();
      setAviso(`Família ou ramo "${atualizada.nome}" atualizado com sucesso.`);
    } catch (err: any) {
      setErro(mensagemErroAPI(err, "Não foi possível atualizar a família ou o ramo."));
    } finally {
      setSalvando(false);
    }
  }

  async function excluirRamo(familiaId: string) {
    if (excluindoId === familiaId || salvandoRamo) return;
    setErro(null);
    setSalvandoRamo(true);
    setExcluindoId(familiaId);
    try {
      await excluirFamilia(familiaId);
      setFamilias((atuais) => atuais.filter((familia) => familia.id !== familiaId));
      setAviso("Ramo excluído com sucesso.");
    } catch (err: any) {
      setErro(mensagemErroAPI(err, "Não foi possível excluir o ramo."));
    } finally {
      setSalvandoRamo(false);
      setExcluindoId(null);
    }
  }

  async function confirmarExclusaoRamo(familia: FamilyType) {
    if (familia.tipo !== "RAMO") return;
    if (!window.confirm(`Deseja excluir o ramo "${familia.nome}"?`)) return;

    excluirRamo(familia.id);
  }

  return (
    <div>
      <NavHeader />
      <div className="container">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <h1>Família</h1>
            <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)" }}>
              {membros.length} {membros.length === 1 ? "pessoa cadastrada" : "pessoas cadastradas"}
            </p>
          </div>
          <Link to="/familia/novo" className="btn-primary">
            + Adicionar membro
          </Link>
        </div>

        {aviso && (
          <p
            style={{
              fontSize: 13,
              background: "var(--bg-success)",
              color: "var(--text-success)",
              padding: 12,
              borderRadius: 8,
              marginBottom: 16,
            }}
          >
            {aviso}
          </p>
        )}

        {carregando && <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>Carregando...</p>}
        {erro && <p style={{ fontSize: 13, color: "var(--text-danger)" }}>{erro}</p>}

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {membros.map((m) => (
            <div key={m.id} className="row-card" style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div className="avatar" style={{ background: "var(--bg-accent)", color: "var(--text-accent)" }}>
                {m.nome.charAt(0).toUpperCase()}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ margin: 0, fontSize: 14, fontWeight: 500 }}>{m.nome}</p>
                <p style={{ margin: 0, fontSize: 12, color: "var(--text-secondary)" }}>
                  {m.grauParentesco}
                  {m.email ? ` · ${m.email}` : " · sem e-mail"}
                </p>
              </div>

              <span
                className="badge"
                style={
                  m.podeGerenciarTarefas
                    ? { background: "var(--bg-accent)", color: "var(--text-accent)" }
                    : { background: "var(--bg-pro)", color: "var(--text-pro)" }
                }
              >
                {m.podeGerenciarTarefas ? "Administrador" : "Membro"}
              </span>

              <button className="btn-secondary" style={{ fontSize: 12, padding: "5px 12px" }} onClick={() => setAtribuirA(m)}>
                Atribuir tarefa
              </button>
            </div>
          ))}

          {!carregando && !erro && membros.length === 0 && (
            <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>Nenhum membro cadastrado ainda.</p>
          )}
        </div>

        {familias.length > 0 && (
          <div className="card" style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0 }}>Famílias e ramos</h3>
              <button
                className="btn-secondary"
                style={{ fontSize: 12 }}
                onClick={() => {
                  setVincularRamoAberto(true);
                  setErro(null);
                }}
              >
                + Vincular ramo
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {familias.map((familia) => (
                <div key={familia.id} className="row-card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <strong style={{ fontSize: 14 }}>
                      {familia.nome}
                      {familia.rotuloRamo ? ` (${familia.rotuloRamo})` : ""}
                    </strong>
                    <p style={{ margin: "2px 0 0", fontSize: 12, color: "var(--text-secondary)" }}>
                      {familia.tipo === "PRINCIPAL" ? "Família principal" : "Ramo"}
                      {familia.endereco ? ` · ${familia.endereco}` : ""}
                    </p>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span className="badge" style={{ background: "var(--bg-accent)", color: "var(--text-accent)" }}>
                      {familia.codigoConvite}
                    </span>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ fontSize: 12, padding: "5px 12px" }}
                      onClick={() => abrirEdicao(familia)}
                    >
                      Editar
                    </button>
                    {familia.tipo === "RAMO" && (
                      <button
                        type="button"
                        className="btn-danger"
                        style={{ fontSize: 12, padding: "5px 12px" }}
                        onClick={() => confirmarExclusaoRamo(familia)}
                        disabled={salvandoRamo || excluindoId === familia.id}
                      >
                        {salvandoRamo && excluindoId === familia.id ? "Excluindo..." : "Excluir"}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {vincularRamoAberto && (
          <div className="card" style={{ marginBottom: 16 }}>
            <h3 style={{ marginTop: 0 }}>Vincular família como ramo</h3>

            <div className="field">
              <label>Código da família</label>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  value={codigoFamilia}
                  onChange={(event) => {
                    setCodigoFamilia(event.target.value.toUpperCase());
                    setFamiliaEncontrada(null);
                  }}
                  placeholder="Ex.: FAM-8634C1A9"
                  autoComplete="off"
                />
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={buscarFamilia}
                  disabled={buscando || salvando || !codigoFamilia.trim()}
                >
                  {buscando ? "Buscando..." : "Buscar"}
                </button>
              </div>
            </div>

            {familiaEncontrada && (
              <div className="card" style={{ marginBottom: 12, background: "var(--bg-accent)" }}>
                <strong style={{ fontSize: 14 }}>{familiaEncontrada.nome}</strong>
                <p style={{ margin: "4px 0 0", fontSize: 12, color: "var(--text-secondary)" }}>
                  {familiaEncontrada.codigoConvite}
                  {familiaEncontrada.endereco ? ` · ${familiaEncontrada.endereco}` : ""}
                </p>
              </div>
            )}

            <div className="field">
              <label>Nome / Rótulo do ramo (opcional)</label>
              <input
                value={rotuloRamo}
                onChange={(event) => setRotuloRamo(event.target.value)}
                placeholder="Ex.: Família do Erick, Ramo Eliane"
                maxLength={50}
              />
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="btn-secondary" onClick={cancelarVincularRamo} disabled={salvando}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={vincularFamilia}
                disabled={salvando || !familiaEncontrada}
              >
                {salvando ? "Vinculando..." : "Vincular família"}
              </button>
            </div>
          </div>
        )}

        {familiaEditando && (
          <div className="card" style={{ marginBottom: 16 }}>
            <h3 style={{ marginTop: 0 }}>Editar família ou ramo</h3>
            <div className="field">
              <label>Nome</label>
              <input
                value={nomeEditando}
                onChange={(event) => setNomeEditando(event.target.value)}
                placeholder="Nome da família ou ramo"
              />
            </div>
            <div className="field">
              <label>Endereço (opcional)</label>
              <input
                value={enderecoEditando}
                onChange={(event) => setEnderecoEditando(event.target.value)}
              />
            </div>
            <div className="field">
              <label>Rótulo (opcional)</label>
              <input
                value={rotuloEditando}
                onChange={(event) => setRotuloEditando(event.target.value)}
                placeholder="Ex.: Família do Erick, Ramo Eliane"
                maxLength={50}
              />
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn-secondary" onClick={cancelarEdicao} disabled={salvando}>Cancelar</button>
              <button className="btn-primary" onClick={confirmarEdicao} disabled={salvando || !nomeEditando.trim()}>
                {salvando ? "Salvando..." : "Salvar alterações"}
              </button>
            </div>
          </div>
        )}
      </div>

      {atribuirA && (
        <NewTaskModal
          assignedToIdInicial={atribuirA.id}
          onCancelar={() => setAtribuirA(null)}
          onCriada={(task) => {
            setAtribuirA(null);
            setAviso(
              `Tarefa "${task.titulo}" atribuída a ${task.assignedTo.nome} para ` +
                new Date(task.horario).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) +
                ". Veja na tela Início."
            );
            setTimeout(() => setAviso(null), 8000);
          }}
        />
      )}
    </div>
  );
}