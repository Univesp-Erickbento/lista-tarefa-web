import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { buscarFamiliaPorCodigo, criarRamoFamilia, editarFamilia, excluirFamilia, listarFamilia, listarFamilias, vincularFamiliaExistente } from "../api/tarefas";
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
  const [novoRamoAberto, setNovoRamoAberto] = useState(false);
  const [modoNovoRamo, setModoNovoRamo] = useState<"criar" | "vincular">("criar");
  const [nomeRamo, setNomeRamo] = useState("");
  const [enderecoRamo, setEnderecoRamo] = useState("");
  const [codigoFamilia, setCodigoFamilia] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [familiaEditando, setFamiliaEditando] = useState<FamilyType | null>(null);
  const [nomeEditando, setNomeEditando] = useState("");
  const [enderecoEditando, setEnderecoEditando] = useState("");
  const [excluindoId, setExcluindoId] = useState<string | null>(null);
  const [salvandoRamo, setSalvandoRamo] = useState(false);
  const [familiaEncontrada, setFamiliaEncontrada] = useState<FamilyType | null>(null);
  const [rotuloRamo, setRotuloRamo] = useState("");
  const [rotuloEditando, setRotuloEditando] = useState("");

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

  async function criarRamo() {
    if (!nomeRamo.trim() || salvando) return;
    setErro(null);
    setSalvando(true);
    try {
      const ramo = await criarRamoFamilia({ nome: nomeRamo.trim(), endereco: enderecoRamo.trim() || undefined });
      setFamilias((atuais) => [...atuais, ramo]);
      setNomeRamo("");
      setEnderecoRamo("");
      setNovoRamoAberto(false);
      setAviso(`Ramo "${ramo.nome}" criado com o código ${ramo.codigoConvite}.`);
    } catch (err: any) {
      setErro(mensagemErroAPI(err, "Não foi possível criar o ramo."));
    } finally {
      setSalvando(false);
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
      const estrutura = await vincularFamiliaExistente(familiaPrincipal.id, codigo, rotuloRamo.trim() || undefined);
      setFamilias([estrutura.familiaPrincipal, ...estrutura.ramos]);
      setCodigoFamilia("");
      setFamiliaEncontrada(null);
      setRotuloRamo("");
      setNovoRamoAberto(false);
      setModoNovoRamo("criar");
      setAviso(`Família vinculada com sucesso pelo código ${codigo}.`);
    } catch (err: any) {
      setErro(mensagemErroAPI(err, "Não foi possível vincular esta família. Verifique o código e tente novamente."));
    } finally {
      setSalvando(false);
    }
  }

  async function buscarFamilia() {
    const codigo = codigoFamilia.trim().toUpperCase();
    if (!codigo || salvando) return;
    setErro(null);
    setSalvando(true);
    try {
      const familia = await buscarFamiliaPorCodigo(codigo);
      setFamiliaEncontrada(familia);
    } catch (err: any) {
      setFamiliaEncontrada(null);
      setErro(mensagemErroAPI(err, "Família não encontrada pelo código informado."));
    } finally {
      setSalvando(false);
    }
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
      setFamilias((atuais) => atuais.map((familia) => familia.id === atualizada.id ? atualizada : familia));
      cancelarEdicao();
      setAviso(`Família ou ramo "${atualizada.nome}" atualizado com sucesso.`);
    } catch (err: any) {
      setErro(mensagemErroAPI(err, "Não foi possível atualizar a família ou o ramo."));
    } finally {
      setSalvando(false);
    }
  }

  function cancelarNovoRamo() {
    setNovoRamoAberto(false);
    setModoNovoRamo("criar");
    setNomeRamo("");
    setEnderecoRamo("");
    setCodigoFamilia("");
    setErro(null);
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
              <button className="btn-secondary" style={{ fontSize: 12 }} onClick={() => setNovoRamoAberto(true)}>
                + Novo ramo
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {familias.map((familia) => (
                <div key={familia.id} className="row-card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <strong style={{ fontSize: 14 }}>{familia.nome}</strong>
                    <p style={{ margin: "2px 0 0", fontSize: 12, color: "var(--text-secondary)" }}>
                      {familia.tipo === "PRINCIPAL" ? "Família principal" : "Ramo"}
                      {familia.endereco ? ` · ${familia.endereco}` : ""}
                      {familia.rotuloRamo ? ` · ${familia.rotuloRamo}` : ""}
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

        {novoRamoAberto && (
          <div className="card" style={{ marginBottom: 16 }}>
            <h3 style={{ marginTop: 0 }}>Novo ramo da família</h3>

            <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
              <button
                type="button"
                className={modoNovoRamo === "criar" ? "btn-primary" : "btn-secondary"}
                onClick={() => {
                  setModoNovoRamo("criar");
                  setErro(null);
                }}
              >
                Criar novo ramo
              </button>
              <button
                type="button"
                className={modoNovoRamo === "vincular" ? "btn-primary" : "btn-secondary"}
                onClick={() => {
                  setModoNovoRamo("vincular");
                  setErro(null);
                }}
              >
                Vincular família existente
              </button>
            </div>

            {modoNovoRamo === "criar" ? (
              <>
                <div className="field">
                  <label>Nome do ramo</label>
                  <input value={nomeRamo} onChange={(event) => setNomeRamo(event.target.value)} placeholder="Ex.: Família do Pai" />
                </div>
                <div className="field">
                  <label>Endereço (opcional)</label>
                  <input value={enderecoRamo} onChange={(event) => setEnderecoRamo(event.target.value)} />
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn-secondary" onClick={cancelarNovoRamo} disabled={salvando}>Cancelar</button>
                  <button className="btn-primary" onClick={criarRamo} disabled={salvando || !nomeRamo.trim()}>
                    {salvando ? "Criando..." : "Criar ramo"}
                  </button>
                </div>
              </>
            ) : (
              <>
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
                      disabled={salvando || !codigoFamilia.trim()}
                    >
                      {salvando ? "Buscando..." : "Buscar"}
                    </button>
                  </div>
                </div>

                {familiaEncontrada && (
                  <div className="card" style={{ marginBottom: 12, background: "var(--bg-accent)" }}>
                    <strong style={{ fontSize: 14 }}>{familiaEncontrada.nome}</strong>
                    <p style={{ margin: "4px 0", fontSize: 12, color: "var(--text-secondary)" }}>
                      {familiaEncontrada.codigoConvite}
                      {familiaEncontrada.endereco ? ` · ${familiaEncontrada.endereco}` : ""}
                    </p>
                  </div>
                )}

                {familiaEncontrada && (
                  <div className="field">
                    <label>Rótulo do ramo (opcional)</label>
                    <input
                      value={rotuloRamo}
                      onChange={(event) => setRotuloRamo(event.target.value)}
                      placeholder="Ex.: Vizinho, escola, colega de trabalho"
                      maxLength={50}
                    />
                  </div>
                )}

                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn-secondary" onClick={cancelarNovoRamo} disabled={salvando}>Cancelar</button>
                  <button
                    className="btn-primary"
                    onClick={vincularFamilia}
                    disabled={salvando || !familiaEncontrada}
                  >
                    {salvando ? "Vinculando..." : "Vincular família"}
                  </button>
                </div>
              </>
            )}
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
                placeholder="Rótulo do ramo"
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
