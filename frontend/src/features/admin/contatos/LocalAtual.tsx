import { useLocation } from "react-router-dom";

/** Expõe o local atual do roteador para asserções em testes. */
export function LocalAtual() {
  const { pathname, search } = useLocation();
  return <p data-testid="local-atual">{`${pathname}${search}`}</p>;
}
