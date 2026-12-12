import Celebration from "./Celebration";

async function getTotalContents() {
  try {
    const res = await fetch(
      "https://www.tabnews.com.br/api/v1/contents?per_page=1&strategy=new",
      {
        next: { revalidate: 60 },
        signal: AbortSignal.timeout(3000),
      },
    );
    if (!res.ok) return null;
    const total = Number(res.headers.get("x-pagination-total-rows"));
    return Number.isFinite(total) ? total : null;
  } catch {
    return null;
  }
}

export default async function Home() {
  const total = await getTotalContents();

  return (
    <main className="page">
      <Celebration />
      <p className="badge">Em construção</p>
      <h1>
        Estamos neste exato momento reconstruindo o TabNews, um lugar na
        internet para quem trabalha com tecnologia e precisa consumir conteúdos
        com valor concreto
      </h1>
      <p className="total">
        {total === null ? (
          "Não foi possível carregar o total de conteúdos agora."
        ) : (
          <>
            <strong>{total.toLocaleString("pt-BR")}</strong> conteúdos
            publicados no TabNews
          </>
        )}
      </p>
      <a className="link" href="https://www.tabnews.com.br">
        Acessar o TabNews oficial
      </a>
    </main>
  );
}
